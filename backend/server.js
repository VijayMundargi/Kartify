import app from "./app.js";
import { ENV } from "./config/env.config.js";
import { connectDb } from "./db/database.js";

const PORT = ENV.PORT;

connectDb();
app.listen(PORT,()=>{
    console.log(`server is running on PORT:${PORT}`);
})