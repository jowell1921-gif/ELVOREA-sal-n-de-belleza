import { getTestDatabaseUrl, prepareTestDatabase } from "./test-database";

export default async function setup() {
  await prepareTestDatabase(getTestDatabaseUrl());
}
