import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRouter from "./routes/authRoutes";
import connectDB from "./config/config";
import cors from "cors";
import blogRouter from "./routes/blogRoutes";
import LLMRouter from "./routes/LLMProcessing";
import userActivityRouter from "./routes/userActivityRoutes";
import socialRoutes from "./routes/socialRoutes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";


dotenv.config();

const port = process.env.PORT || 3000;
const app = express();

// Browsers allowed to send credentialed requests, from CLIENT_URL (comma
// separated). Defaults to the local Vite dev server.
const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const corsOptions = {
    origin: allowedOrigins,
    credentials: true,

}

app.use(express.json());
app.use(cookieParser());
app.use(cors(corsOptions));
app.use("/api/auth", authRouter);
app.use("/api/llm", LLMRouter);
app.use("/api/blog", blogRouter);
app.use("/api/user", userActivityRouter);
app.use("/api/social", socialRoutes);

// ? Terminal handlers: unmatched routes first, then anything thrown or
// ? forwarded with next(error). Both answer with the shared envelope.
app.use(notFoundHandler);
app.use(errorHandler);


app.listen(port, () => {
    connectDB()
    console.log(`Server running on port : ${port}`);
})