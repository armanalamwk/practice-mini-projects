const express=require('express');
const app=express();
const session = require('express-session');
const { isLoggedIn } = require("./middleware");
app.use(express.urlencoded({ extended: true }));
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

const port=8080;
require("dotenv").config();

const bcrypt=require('bcrypt');
const saltRound=10;

const mongoose=require('mongoose');

main().catch(err => console.log(err));

async function main() {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("mongo connected successfuly");
    
}


const User = require('./models/user');


app.set('view engine','ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(session({
    secret: "mysecretkey",
    resave: false,
    saveUninitialized: false,


    cookie: {
        maxAge: 1000 * 60 * 60 * 24,
        httpOnly: true
    }
}));

app.get("/login",(req,res)=>{
    res.render("loginForm");
    console.log("Home page working");
    
})

app.post("/login",async(req,res)=>{
    let{email,password}=req.body;
    let user= await User.findOne({email:email});
    console.log(user);
    if(!user){
         return console.send("email not found");
       
  
    }
    const isMatch = await bcrypt.compare(password, user.password);


      if(!isMatch){
       return res.send("incorrect password")
    }
    req.session.userId = user._id;
    console.log(req.session.userId);

     res.redirect("/dashboard");
    
    
});

app.get("/dashboard",isLoggedIn,async(req,res)=>{
    const user = await User.findById(req.session.userId)
        .select("name email");

    res.render("dashboard", { user });
});

app.get("/signup",(req,res)=>{
    res.render("signup");
   
})

app.post("/signup", async(req,res)=>{
  let {name,email,password}= req.body;
  if(await User.findOne({email})){
    return res.send("email already exist");
  }
  const newUser= new User({
  });
  console.log(req.body);
   newUser.name=name;
    newUser.email=email;
    newUser.password=await bcrypt.hash(password,10 ) ;

    await newUser.save();
    console.log(newUser);
    res.send("Account Creataed Successfully");
    
    


 
});

app.post("/logout",(req,res)=>{

    req.session.destroy((err) => {
        if (err) {
            return res.send("Error while logging out");
        }

        res.clearCookie("connect.sid");
        res.redirect("/login");
    });
    
});




app.listen(port,()=>{
    console.log(`Server Working on http://localhost:${port}`);
})

