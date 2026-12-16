const projectDb = db.getSiblingDB("hse_academic_records");
projectDb.createUser({
  user: "hse_user",
  pwd: process.env.HSE_PASSWORD,
  roles: [{ role: "readWrite", db: projectDb.getName() }]
});
