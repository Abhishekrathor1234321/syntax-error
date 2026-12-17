// Run once from the server folder: node seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const Project = require('./Models/Project');
const data = require('./data/projects.json');

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGO_URL || process.env.MONGO_CONN);
  await Project.bulkWrite(data.map(p => ({
    updateOne: { filter: { repo: p.repo }, update: p, upsert: true },
  })));
  console.log(`${data.length} projects saved`);
  await mongoose.disconnect();
})().catch(err => { console.error(err); process.exit(1); });