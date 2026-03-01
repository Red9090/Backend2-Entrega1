import { Router, json, urlencoded } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const router = Router();

router.use(json());
router.use(urlencoded({ extended: false }));

router.post("/login", async (req, res, next) => {
    passport.authenticate("login", (err, user, info) => {
        if (err) return next(err);
        if (!user) {
            return res.status(401).json({ error: info.message });
        }
        
        const token = jwt.sign(
            { sub: user._id, email: user.email, role: user.role },
            env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        
        res.cookie("jwt", token, { httpOnly: true, maxAge: 3600000 });
        res.json({ status: "success", token });
    })(req, res, next);
});

router.get("/current", passport.authenticate("jwt", { session: false }), (req, res) => {
    res.json(req.user);
});

router.post("/logout", (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.status(500).json({ error: "Could not logout" });
        }
        req.session.destroy();
        res.clearCookie("jwt");
        res.redirect('/login');
    });
});

router.get("/github-login", passport.authenticate("github"));

router.get("/github-callback", passport.authenticate("github", { failureRedirect: "/login" }), (req, res) => {
    const token = jwt.sign(
        { sub: req.user._id, email: req.user.email, role: req.user.role },
        env.JWT_SECRET,
        { expiresIn: '1h' }
    );
    
    res.cookie("jwt", token, { httpOnly: true, maxAge: 3600000 });
    res.redirect("/profile");
});

export default router;