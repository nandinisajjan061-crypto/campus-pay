const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, "data.json");
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      users: [{ id: 1, name: "CampusPay Admin", usn: "ADMIN", email: "admin@campuspay.local", password: "Admin@12345", role: "admin" }],
      fees: [],
      payments: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function saveDB(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function publicUser(u) { const { password, ...safe } = u; return safe; }

app.get("/api/health", (req,res)=>res.json({ok:true,message:"CampusPay backend running"}));

app.post("/api/register", (req,res)=>{
  const {name,usn,email,password}=req.body;
  if(!name||!usn||!email||!password||password.length<8) return res.status(400).json({error:"Fill all fields; password must be 8+ characters."});
  const db=loadDB();
  if(db.users.some(u=>u.usn.toLowerCase()===usn.toLowerCase()||u.email.toLowerCase()===email.toLowerCase())) return res.status(409).json({error:"USN or email already registered."});
  const user={id:Date.now(),name,usn:usn.toUpperCase(),email,password,role:"student"};
  db.users.push(user);saveDB(db);res.json({user:publicUser(user)});
});

app.post("/api/login",(req,res)=>{
  const {identity,password}=req.body; const db=loadDB();
  const user=db.users.find(u=>u.usn.toLowerCase()===String(identity).toLowerCase()||u.email.toLowerCase()===String(identity).toLowerCase());
  if(!user||user.password!==password)return res.status(401).json({error:"Invalid login details."});
  res.json({user:publicUser(user)});
});

app.get("/api/fees/:userId",(req,res)=>{
  const db=loadDB(), uid=Number(req.params.userId);
  const fees=db.fees.filter(f=>f.userId===uid).map(f=>({...f,paid:db.payments.filter(p=>p.feeId===f.id&&p.status==="SUCCESS").reduce((s,p)=>s+p.amount,0)}));
  res.json({fees,payments:db.payments.filter(p=>p.userId===uid).sort((a,b)=>b.date.localeCompare(a.date))});
});

app.post("/api/admin/student",(req,res)=>{
  const {name,usn,email}=req.body; const db=loadDB();
  if(!name||!usn||!email)return res.status(400).json({error:"All fields are required."});
  if(db.users.some(u=>u.usn.toLowerCase()===usn.toLowerCase()||u.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:"USN/email already exists."});
  const user={id:Date.now(),name,usn:usn.toUpperCase(),email,password:"Student@123",role:"student"};
  db.users.push(user);saveDB(db);res.json({user:publicUser(user),temporaryPassword:"Student@123"});
});

app.get("/api/admin/overview",(req,res)=>{
  const db=loadDB();
  res.json({students:db.users.filter(u=>u.role==="student").map(publicUser),fees:db.fees,payments:db.payments});
});

app.post("/api/admin/fee",(req,res)=>{
  const {userId,title,total,dueDate}=req.body; const db=loadDB();
  if(!userId||!title||Number(total)<=0||!dueDate)return res.status(400).json({error:"Enter student, fee title, amount and due date."});
  if(!db.users.some(u=>u.id===Number(userId)))return res.status(404).json({error:"Student not found."});
  const fee={id:Date.now(),userId:Number(userId),title,total:Number(total),dueDate};
  db.fees.push(fee);saveDB(db);res.json({fee});
});

app.post("/api/fees/:feeId/pay",(req,res)=>{
  const {userId,amount}=req.body; const db=loadDB();
  const fee=db.fees.find(f=>f.id===Number(req.params.feeId)&&f.userId===Number(userId));
  if(!fee)return res.status(404).json({error:"Fee not found."});
  const paid=db.payments.filter(p=>p.feeId===fee.id&&p.status==="SUCCESS").reduce((s,p)=>s+p.amount,0);
  const remaining=Math.max(0,fee.total-paid), value=Number(amount);
  if(!Number.isFinite(value)||value<=0||value>remaining)return res.status(400).json({error:"Enter a valid amount within the remaining balance."});
  const payment={id:Date.now(),feeId:fee.id,userId:fee.userId,amount:value,transactionId:"CP-"+crypto.randomBytes(5).toString("hex").toUpperCase(),status:"SUCCESS",date:new Date().toISOString()};
  db.payments.push(payment);saveDB(db);
  res.json({payment,message:"Demo payment recorded. No real money was transferred."});
});

app.listen(PORT,()=>console.log(`CampusPay running at http://localhost:${PORT}`));
