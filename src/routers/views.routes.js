import { Router } from "express";
import { validateSession } from "../middlewares/session.middlewares.js";

const router = Router();

router.get("/login", async (req, res) => {
    res.render("login");
});

router.get("/register", async (req, res) => {
    res.render("register");
});

router.get("/failed-register", async (req, res) => {
    res.send("el registro falló, intente de nuevo")
});

router.get("/register-failed", async (req, res) => {
    res.send("Registration failed");
});

router.use(validateSession);

router.get("/profile", async (req, res) => {
    const user = req.user || req.session.user;
    res.render("profile", {
        user: user && typeof user.toJSON === 'function' ? user.toJSON() : user
    });
});

export default router;