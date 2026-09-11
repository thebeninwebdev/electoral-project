import { loadEnvConfig } from "@next/env";
import { MongoClient } from "mongodb";

loadEnvConfig(process.cwd());

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB ?? "electoral_voting";

if (!uri) throw new Error("MONGODB_URI must be configured.");

const firstNames = ["Adebayo", "Chioma", "Ibrahim", "Amina", "Chinedu", "Yetunde", "Musa", "Ngozi", "Emeka", "Fatima"];
const middleNames = ["Oluwaseun", "Adaeze", "Sani", "Zainab", "Chukwu", "Abiola", "Bello", "Nkiruka", "Obinna", "Halima"];
const surnames = ["Adeyemi", "Okafor", "Mohammed", "Bello", "Eze", "Balogun", "Abubakar", "Nwosu", "Umeh", "Garba"];
const locations = [
  { state: "Lagos", lga: "Ikeja", ward: "Ikeja Ward A", senatorialDistrict: "Lagos West", federalConstituency: "Ikeja", stateConstituency: "Ikeja I" },
  { state: "Kano", lga: "Nassarawa", ward: "Nassarawa Ward", senatorialDistrict: "Kano Central", federalConstituency: "Nassarawa", stateConstituency: "Nassarawa" },
  { state: "Rivers", lga: "Port Harcourt", ward: "Port Harcourt Ward 1", senatorialDistrict: "Rivers East", federalConstituency: "Port Harcourt City", stateConstituency: "Port Harcourt I" },
  { state: "Enugu", lga: "Enugu North", ward: "Ogui New Layout", senatorialDistrict: "Enugu East", federalConstituency: "Enugu North/South", stateConstituency: "Enugu North" },
  { state: "Kaduna", lga: "Kaduna North", ward: "Ungwan Sarki", senatorialDistrict: "Kaduna Central", federalConstituency: "Kaduna North", stateConstituency: "Kaduna North I" },
  { state: "Oyo", lga: "Ibadan North", ward: "Bodija", senatorialDistrict: "Oyo South", federalConstituency: "Ibadan North", stateConstituency: "Ibadan North I" },
  { state: "Anambra", lga: "Awka South", ward: "Awka Ward 2", senatorialDistrict: "Anambra Central", federalConstituency: "Awka North/South", stateConstituency: "Awka South I" },
  { state: "Borno", lga: "Maiduguri", ward: "Maisandari", senatorialDistrict: "Borno Central", federalConstituency: "Maiduguri", stateConstituency: "Maiduguri I" },
  { state: "Edo", lga: "Oredo", ward: "GRA/Etete", senatorialDistrict: "Edo South", federalConstituency: "Oredo", stateConstituency: "Oredo East" },
  { state: "FCT", lga: "Abuja Municipal", ward: "Gwarinpa", senatorialDistrict: "FCT", federalConstituency: "AMAC/Bwari", stateConstituency: "AMAC" },
];

async function main() {
  const client = new MongoClient(uri!);
  await client.connect();

  try {
    const voters = client.db(databaseName).collection("voters");
    const now = new Date();
    const operations = Array.from({ length: 100 }, (_, index) => {
      const number = index + 1;
      const padded = String(number).padStart(4, "0");
      const location = locations[index % locations.length];
      const voter = {
        voterId: `TEST-VOTER-${padded}`,
        firstName: firstNames[index % firstNames.length],
        middleName: middleNames[(index * 3) % middleNames.length],
        surname: surnames[(index * 7) % surnames.length],
        dateOfBirth: `${1965 + (index % 35)}-${String((index % 12) + 1).padStart(2, "0")}-${String((index % 27) + 1).padStart(2, "0")}`,
        email: `voter${padded}@example.test`,
        phoneNumber: `080${String(10000000 + number).slice(-8)}`,
        ...location,
        pollingUnit: `${location.ward} Polling Unit ${String((index % 5) + 1).padStart(2, "0")}`,
        isEligible: true,
        status: "active",
        updatedAt: now,
      };

      return {
        updateOne: {
          filter: { voterId: voter.voterId },
          update: { $set: voter, $setOnInsert: { createdAt: now } },
          upsert: true,
        },
      };
    });

    const result = await voters.bulkWrite(operations);
    const seededCount = await voters.countDocuments({ voterId: /^TEST-VOTER-/ });
    console.log(`Seed complete: ${result.upsertedCount} inserted, ${result.modifiedCount} updated, ${seededCount} test voters present.`);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
