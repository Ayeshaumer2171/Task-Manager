const Task = require('../models/Task');

exports.getTasks = async (req, res) => {

  let tasks;
  if (req.user.role === 'admin') {
    tasks = await Task.find().populate('users', 'username email');
  }else{   
      tasks = await Task.find({ users: req.user._id }).populate('users', 'username email');   
  }
res.status(200).json(tasks);
};


exports.createTask = async (req, res) => {

  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admin can create tasks' });
  }

  const { title, description, userIds } = req.body;

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ message: 'At least one user must be assigned to the task' });
  }

  const task = await Task.create({
    title,
    description,
    users: userIds,
  });

  const populatedTask = await Task.findById(task._id).populate('users', 'username email');
  res.status(201).json(populatedTask);

}



exports.updateTask = async (req, res) => {
    try{

  const task=await Task.findById(req.params.id);

 if (!task) return res.status(404).json({ message: 'Task not found' });

  // Check if user has permission (admin or user is in the assigned users array)
  if( req.user.role !== 'admin' && !task.users.some(userId => userId.toString() === req.user._id.toString())){
return res.status(403).json({ message: 'Not allowed' });
  }

  // If admin is updating userIds, use it; otherwise keep existing users
  const updateData = { ...req.body };
  if (req.user.role === 'admin' && req.body.userIds) {
    if (!Array.isArray(req.body.userIds) || req.body.userIds.length === 0) {
      return res.status(400).json({ message: 'At least one user must be assigned to the task' });
    }
    updateData.users = req.body.userIds;
    delete updateData.userIds;
  } else if (req.body.userId) {
    // Backward compatibility: if userId (singular) is provided, convert to array
    updateData.users = [req.body.userId];
    delete updateData.userId;
  }
  // Remove userId/userIds from updateData if they weren't meant to be saved directly
  delete updateData.userId;
  delete updateData.userIds;

const updatedTask = await Task.findByIdAndUpdate(
    req.params.id, updateData, 
    { new: true, runValidators: true }).populate('users', 'username email');

    res.status(200).json(updatedTask);
    }catch(error){
      res.status(500).json({ message: error.message });

    }
}


exports.deleteTask = async (req, res) => {

  try {

    const task = await Task.findById(req.params.id);

    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Check if user has permission (admin or user is in the assigned users array)
    if ( req.user.role !== 'admin' && !task.users.some(userId => userId.toString() === req.user._id.toString())) return res.status(401).json({ message: 'Not allowed' });


    await Task.deleteOne({ _id: req.params.id });

    res.status(200).json({ message: 'Task removed' });

  } catch (error) {

    res.status(500).json({ message: error.message });

  }

};