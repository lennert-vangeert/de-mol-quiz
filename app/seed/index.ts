import { SEED_PASSWORD } from "./auth.js";
import { seedAll } from "./seed.js";

seedAll(process.argv.includes("--bootstrap"))
  .then((users) => {
    console.log(`Seeded logins: ${users.map((u) => u.email).join(", ")}`);
    console.log(`Password: ${SEED_PASSWORD}`);
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
