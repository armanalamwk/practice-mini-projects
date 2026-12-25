const express=require('express');
const app=express();
const session = require('express-session');
const {signupSchema, loginSchema}= require("./schema");
const ExpressError= require("./utils/ExpressError");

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
app.get("/test-error",(req,res)=>{
    throw new ExpressError(404,"Page Not Found");
})
app.get("/login",(req,res)=>{
    res.render("loginForm");
    console.log("Home page working");
    
})

app.post("/login", async (req, res, next) => {
    try {
        const { error } = loginSchema.validate(req.body);

        if (error) {
            throw new ExpressError(400, error.details[0].message);
        }

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            throw new ExpressError(404, "Account does not exist");
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            throw new ExpressError(401, "Incorrect password");
        }

        req.session.userId = user._id;

        res.redirect("/dashboard");

    } catch (err) {
        next(err);
    }
});

app.get("/dashboard", isLoggedIn, async (req, res, next) => {
    try {
        const user = await User.findById(req.session.userId)
            .select("name email");

        if (!user) {
            req.session.destroy(() => {
                res.redirect("/login");
            });
            return;
        }

        res.render("dashboard", { user });

    } catch (err) {
        next(err);
    }
});

app.get("/signup",(req,res)=>{
    res.render("signup");
   
})

app.post("/signup", async (req, res, next) => {
    try {
        const { error } = signupSchema.validate(req.body);

        if (error) {
            throw new ExpressError(400, error.details[0].message);
        }

        let { name, email, password } = req.body;

        if (await User.findOne({ email })) {
            throw new ExpressError(409, "Email already exists");
        }

        const newUser = new User({
            name,
            email,
            password: await bcrypt.hash(password, 10)
        });

        await newUser.save();

        res.send("Account Created Successfully");

    } catch (err) {
        next(err);
    }
});

app.post("/logout", (req, res, next) => {
    req.session.destroy((err) => {
        if (err) {
            return next(err);
        }

        res.clearCookie("connect.sid");
        res.redirect("/login");
    });
});




app.listen(port,()=>{
    console.log(`Server Working on http://localhost:${port}`);
})


app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went wrong" } = err;

    res.status(statusCode).send(message);
});
