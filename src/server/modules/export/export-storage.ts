import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";

export async function uploadExportArtifact(input: {
  buffer: Buffer;
  fileName: string;
  jobId: string;
  mimeType: string;
  userId: string;
}): Promise<string> {
  const storageFileId = ID.unique();
  const storagePath = `exports/${input.userId}/${input.jobId}/${input.fileName}`;

  await getServerStorage().createFile({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
    file: InputFile.fromBuffer(input.buffer, storagePath),
  });

  return storageFileId;
}

export async function downloadExportArtifact(storageFileId: string): Promise<Buffer> {
  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
  });

  return Buffer.from(arrayBuffer);
}
