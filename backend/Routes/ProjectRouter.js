const router = require('express').Router();
const { getProjects } = require('../Controllers/ProjectController');

router.get('/', getProjects);

module.exports = router;