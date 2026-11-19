const {TaskRepository}=require("./task.repository");
const {AuditService}=require("../../infrastructure/audit/audit.service");
class TaskService{
 constructor(){this.repo=new TaskRepository();this.audit=new AuditService();}
 list(){return this.repo.list();}
 async create(actorId,data){
  const [task]=await this.repo.create({
   entity_type:data.entityType,entity_id:data.entityId,
   assigned_to:data.assignedTo||null,status:"OPEN"
  });
  await this.audit.log({actorId,action:"CREATE",entityType:"WORKFLOW_TASK",
   entityId:task.task_id,payload:data});
  return task;
 }
}
module.exports={TaskService};
