import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GitHubStrategy } from "passport-github2";
import { ExtractJwt, Strategy as JWTStrategy } from "passport-jwt";
import { userModel } from "../models/userModel.js";
import { env } from "./env.js";
import bcrypt from "bcrypt";
import crypto from "crypto";

function initializePassport() {
    passport.use("register",
        new LocalStrategy({
            passReqToCallback: true,
            usernameField: "email",
            passwordField: "password"
        },
            async (req, email, password, done) => {
                try {
                    const userData = req.body;
                    const userExists = await userModel.findOne({ email });
                    if (userExists) {
                        return done(null, false, { message: "User already exists" });
                    }
                    
                    const newUser = await userModel.create({ 
                        ...userData, 
                        password: password,
                        oauthProvider: null
                    });
                    return done(null, newUser);
                } catch (error) {
                    return done(error);
                }
            })
    );
    
    passport.use("login",
        new LocalStrategy({
            usernameField: "email",
            passwordField: "password"
        },
            async (email, password, done) => {
                try {
                    const user = await userModel.findOne({ email }).lean();
                    
                    if (!user) {
                        return done(null, false, { message: "Invalid credentials" });
                    }
                    
                    if (user.oauthProvider) {
                         return done(null, false, { message: "Please use OAuth provider to login" });
                    }
                    
                    const isValidPassword = bcrypt.compareSync(password, user.password);
                    
                    if (isValidPassword) {
                        return done(null, user);
                    } else {
                        return done(null, false, { message: "Invalid credentials" });
                    }
                } catch (error) {
                    return done(error);
                }
            })
    );

    passport.use("github", new GitHubStrategy({
        clientID: env.GITHUB_CLIENT,
        clientSecret: env.GITHUB_SECRET,
        callbackURL: env.GITHUB_CALLBACKURL
    },
        async (accessToken, refreshToken, profile, done) => {
            try {
                let email = null;
                
                if (profile.emails && profile.emails.length > 0) {
                    email = profile.emails.find(email => email.primary)?.value || profile.emails[0].value;
                }
                
                if (!email) {
                    email = `${profile.username}@github-temp.com`;
                }

                const existingUser = await userModel.findOne({ email });
                
                if (existingUser) {
                    return done(null, existingUser);
                } else {
                    const tempPassword = crypto.randomBytes(20).toString('hex');
                    const hashedTempPassword = bcrypt.hashSync(tempPassword, bcrypt.genSaltSync(10));

                    const newUser = await userModel.create({
                        first_name: profile.name?.givenName || profile.username || 'GitHub User',
                        last_name: profile.name?.familyName || '',
                        email: email,
                        password: hashedTempPassword,
                        age: 18,
                        role: "user",
                        oauthProvider: "github"
                    });
                    return done(null, newUser);
                }
            } catch (error) {
                return done(error, null);
            }
        }
    ));

    passport.use("jwt", new JWTStrategy({
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: env.JWT_SECRET
    }, async (payload, done) => {
        try {
            const user = await userModel.findById(payload.sub).lean();
            if (user) {
                return done(null, user);
            } else {
                return done(null, false);
            }
        } catch (error) {
            return done(error);
        }
    }));

    passport.serializeUser((user, done) => {
        done(null, user._id);
    });

    passport.deserializeUser(async (id, done) => {
        try {
            const user = await userModel.findById(id);
            done(null, user);
        } catch (error) {
            done(error, null);
        }
    });
}

export default initializePassport;