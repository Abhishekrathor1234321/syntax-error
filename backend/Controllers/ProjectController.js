const Project = require('../Models/Project');

const getProjects = async (req, res) => {
  try {
    res.json(await Project.find().sort('order').lean());
  } catch (err) {
    res.status(500).json({ message: 'Could not load projects' });
  }
};

module.exports = { getProjects };