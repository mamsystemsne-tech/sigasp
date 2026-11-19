const jwt=require("jsonwebtoken");
function auth(req,res,next){const h=req.headers.authorization||"";const token=h.startsWith("Bearer ")?h.slice(7):null;if(!token)return res.status(401).json({error:"Unauthorized"});try{req.user=jwt.verify(token,process.env.JWT_SECRET||"DEV_ONLY_CHANGE_ME");next()}catch(e){return res.status(401).json({error:"Invalid token"})}}
function roles(...allowed){return (req,res,next)=>allowed.includes(req.user?.role)?next():res.status(403).json({error:"Forbidden"})}
module.exports={auth,roles};
