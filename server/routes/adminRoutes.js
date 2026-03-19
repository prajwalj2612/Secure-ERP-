const router = require("express").Router();
const User = require("../models/User");

router.get("/stats", async(req,res)=>{

 const students = await User.countDocuments({role:"student"});
 const faculty = await User.countDocuments({role:"faculty"});

 res.json({
  students,
  faculty
 });

});

module.exports = router;
