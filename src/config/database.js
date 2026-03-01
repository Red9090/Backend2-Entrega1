import { connect } from "mongoose";
import { env } from "./env.js"

export async function mongoConnect(){
    await connect(env.MONGO_URL);
}
