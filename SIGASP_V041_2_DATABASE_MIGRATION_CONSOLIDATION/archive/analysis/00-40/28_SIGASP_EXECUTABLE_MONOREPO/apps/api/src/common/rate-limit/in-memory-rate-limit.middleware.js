const {TooManyRequestsException}=require("@nestjs/common");
const buckets=new Map();
function rateLimit({windowMs=60000,max=100}={}){
 return (req,res,next)=>{
  const key=req.ip||"unknown",now=Date.now();
  const bucket=buckets.get(key)||{start:now,count:0};
  if(now-bucket.start>=windowMs){bucket.start=now;bucket.count=0;}
  bucket.count++;buckets.set(key,bucket);
  if(bucket.count>max) return next(new TooManyRequestsException());
  next();
 };
}
module.exports={rateLimit};
