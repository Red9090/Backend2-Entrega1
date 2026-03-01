import express from "express";
import __dirname from "./utils.js";
import handlebars from "express-handlebars";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js"
import { mongoConnect } from "./config/database.js";
import initializePassport from "./config/passport.js";

import usersRouter from "./routers/users.routes.js";
import sessionsRouter from "./routers/sessions.routes.js"
import viewsRouter from "./routers/views.routes.js"

import session from "express-session";
import MongoStore from "connect-mongo";
import passport from "passport";

const app = express();

app.engine("handlebars", handlebars.engine({
    layoutsDir: __dirname + "/views/layout",
    defaultLayout: 'main'
}));
app.set("view engine", "handlebars");
app.set("views", __dirname + "/views");

app.use(express.static(__dirname + "/public"));

app.use(cookieParser());

initializePassport();
app.use(passport.initialize());

app.use(session({
    cookie: {
        maxAge: 3600000,
        httpOnly: true
    },
    store: MongoStore.create({
        mongoUrl: env.MONGO_URL,
        ttl: 3600
    }),
    secret: env.COOKIE_SECRET,
    resave: false,
    saveUninitialized: false
}));

app.use(passport.session());

app.use("/api/sessions", sessionsRouter);
app.use("/api/users", usersRouter);
app.use("/", viewsRouter);

app.listen(env.PORT, () => {
    console.log("Server running on port " + env.PORT)
    mongoConnect().then(() => console.log("Connected to DB"))
})