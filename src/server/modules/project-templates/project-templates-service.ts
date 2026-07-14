import * as projectTemplatesRepo from "@/server/db/repositories/project-templates";
import * as projectsRepo from "@/server/db/repositories/projects";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import { assertAdmin } from "@/server/modules/auth/admin";
import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
import { getOwnedProject } from "@/server/modules/projects/project-access";
import { toEditorState } from "@/server/modules/projects/project-serializers";
import { scheduleProjectThumbRefresh } from "@/server/modules/projects/project-thumb-scheduler";
import { canOwnMoreProjects, FREE_MAX_PROJECTS } from "@/server/modules/projects/projects-limits";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/error-codes";

import { toAdminProjectTemplate, toProjectTemplateSummary } from "./serializers";
import { buildProjectConfigFromTemplate, snapshotProjectConfig } from "./template-config";
import { generateTemplateImageStorageFileIds, replaceTemplateImages } from "./template-thumb-service";

import type { CreateProjectTemplateInput, UpdateProjectTemplateInput } from "./schemas";
import type { ProjectTemplateRow } from "@/server/db/types";

async function resolveNextSortOrder(): Promise<number> {
  const templates = await projectTemplatesRepo.listAll();

  if (templates.length === 0) {
    return 0;
  }

  return Math.max(...templates.map((template) => template.sortOrder)) + 1;
}

async function storeTemplateImages(template: ProjectTemplateRow, ownerId: string): Promise<ProjectTemplateRow> {
  const { thumbStorageFileId, previewStorageFileId } = await generateTemplateImageStorageFileIds(template, ownerId);

  return projectTemplatesRepo.update(template.id, { thumbStorageFileId, previewStorageFileId });
}

export async function listPublicTemplates() {
  const templates = await projectTemplatesRepo.listEnabled();

  return templates.map((template) => toProjectTemplateSummary(template));
}

export async function listAdminTemplates(adminUserId: string) {
  assertAdmin(adminUserId);

  const templates = await projectTemplatesRepo.listAll();

  return templates.map((template) => toAdminProjectTemplate(template));
}

export async function createTemplate(adminUserId: string, dto: CreateProjectTemplateInput) {
  assertAdmin(adminUserId);

  const sourceProject = await getOwnedProject(dto.sourceProjectId, adminUserId);
  const existing = await projectTemplatesRepo.findBySourceProjectId(dto.sourceProjectId);

  if (existing) {
    throw new ConflictError(API_ERROR.PROJECT_TEMPLATE_ALREADY_EXISTS);
  }

  const configSnapshot = snapshotProjectConfig(sourceProject.config);

  const created = await projectTemplatesRepo.insert({
    sourceProjectId: dto.sourceProjectId,
    name: dto.name,
    description: dto.description,
    config: configSnapshot,
    disabled: false,
    previewStorageFileId: null,
    thumbStorageFileId: null,
    sortOrder: await resolveNextSortOrder(),
  });

  return toAdminProjectTemplate(await storeTemplateImages(created, adminUserId));
}

export async function updateTemplate(adminUserId: string, templateId: string, dto: UpdateProjectTemplateInput) {
  assertAdmin(adminUserId);

  const template = await projectTemplatesRepo.findById(templateId);

  if (!template) {
    throw new NotFoundError(API_ERROR.PROJECT_TEMPLATE_NOT_FOUND);
  }

  const sourceProject = await getOwnedProject(template.sourceProjectId, adminUserId);
  const configSnapshot = snapshotProjectConfig(sourceProject.config);

  const updated = await projectTemplatesRepo.update(templateId, {
    name: dto.name,
    description: dto.description,
    disabled: dto.disabled,
    config: configSnapshot,
  });

  const { thumbStorageFileId, previewStorageFileId } = await replaceTemplateImages(updated, adminUserId);

  return toAdminProjectTemplate(
    await projectTemplatesRepo.update(templateId, { thumbStorageFileId, previewStorageFileId }),
  );
}

export async function deleteTemplate(adminUserId: string, templateId: string): Promise<void> {
  assertAdmin(adminUserId);

  const template = await projectTemplatesRepo.findById(templateId);

  if (!template) {
    throw new NotFoundError(API_ERROR.PROJECT_TEMPLATE_NOT_FOUND);
  }

  await projectTemplatesRepo.remove(templateId);
}

export async function getPublicTemplate(templateId: string): Promise<ProjectTemplateRow> {
  const template = await projectTemplatesRepo.findById(templateId);

  if (!template || template.disabled) {
    throw new NotFoundError(API_ERROR.PROJECT_TEMPLATE_NOT_FOUND);
  }

  return template;
}

export async function deleteTemplateBySourceProjectId(sourceProjectId: string): Promise<void> {
  await projectTemplatesRepo.deleteBySourceProjectId(sourceProjectId);
}

export async function createProjectFromTemplate(userId: string, templateId: string) {
  const template = await projectTemplatesRepo.findById(templateId);

  if (!template || template.disabled) {
    throw new NotFoundError(API_ERROR.PROJECT_TEMPLATE_NOT_FOUND);
  }

  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.USER_NOT_FOUND);
  }

  return withKeyedLock(`project-quota:${userId}`, async () => {
    const projectCount = await projectsRepo.countByOwner(userId);

    if (!canOwnMoreProjects(user.subscriptionTier, projectCount)) {
      throw new BadRequestError(API_ERROR.PROJECT_QUOTA_EXCEEDED, {
        params: { maxCount: FREE_MAX_PROJECTS },
      });
    }

    const created = await projectsRepo.insert({
      ownerId: userId,
      name: "Untitled poster",
      config: buildProjectConfigFromTemplate(template.config),
      guestTokenHash: null,
      guestTokenExpiresAt: null,
      thumbStorageFileId: null,
      thumbContentSignature: null,
      lastSavedAt: null,
    });

    scheduleProjectThumbRefresh(created.id, computeProjectContentSignature(created));

    return toEditorState(await getOwnedProject(created.id, userId));
  });
}
