import app from "./src/app.js";
import { ENV } from "./src/config/env.config.js";
import { connectDb } from "./src/db/database.js";

const PORT = ENV.PORT;

connectDb();
app.listen(PORT,()=>{
    console.log(`server is running on PORT:${PORT}`);
})