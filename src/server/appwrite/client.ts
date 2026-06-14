import { Account, Client, Storage, TablesDB, Users } from "node-appwrite";

import { getAppwriteApiKey, getAppwriteEndpoint, getAppwriteProjectId } from "@/server/appwrite/config";

let serverClient: Client | null = null;
let publicClient: Client | null = null;

function createClient(apiKey?: string): Client {
  const client = new Client().setEndpoint(getAppwriteEndpoint()).setProject(getAppwriteProjectId());

  if (apiKey) {
    client.setKey(apiKey);
  }

  return client;
}

export function getServerAppwriteClient(): Client {
  serverClient ??= createClient(getAppwriteApiKey());

  return serverClient;
}

/** Client without API key — for Account email/password sessions on the server. */
export function getPublicAppwriteClient(): Client {
  publicClient ??= createClient();

  return publicClient;
}

export function getServerTablesDb(): TablesDB {
  return new TablesDB(getServerAppwriteClient());
}

export function getServerStorage(): Storage {
  return new Storage(getServerAppwriteClient());
}

export function getServerUsers(): Users {
  return new Users(getServerAppwriteClient());
}

export function getServerAccount(): Account {
  return new Account(getServerAppwriteClient());
}

export function getServerAccountWithJwt(jwt: string): Account {
  const client = createClient();

  client.setJWT(jwt);

  return new Account(client);
}

export function getServerAccountWithSession(sessionSecret: string): Account {
  const client = createClient();

  client.setSession(sessionSecret);

  return new Account(client);
}

export function getPublicAccount(): Account {
  return new Account(getPublicAppwriteClient());
}
