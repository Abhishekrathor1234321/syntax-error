const mongoose = require('mongoose');

module.exports = mongoose.model('Project', new mongoose.Schema({
  order: Number, fieldId: Number, field: String, icon: String, color: String,
  name: String, repo: { type: String, unique: true },
  tech: [String], idea: String, about: String,
}));