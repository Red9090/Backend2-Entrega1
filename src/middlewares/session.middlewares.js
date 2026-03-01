import { validateToken } from "../utils.js";
import { env } from "../config/env.js";

export async function validateSession(req, res, next) {
    if ((req.session && req.session.user) || req.user) {
        next();
    }
    else {
        res.redirect("/login");
    }
}

export async function validateJwtSession(req, res, next) {

    if (req.cookies.jwt) {
        const user = validateToken(req.cookies.jwt + env.COOKIE_SECRET);
        req.user = user;
        next();
    } else {
        res.redirect("/login");
    }
}
