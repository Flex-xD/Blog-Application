import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRouter from "./routes/authRoutes";
import connectDB from "./config/config";
import { getTrustProxy, requireEnv } from "./config/env";
import cors from "cors";
import blogRouter from "./routes/blogRoutes";
import LLMRouter from "./routes/LLMProcessing";
import userActivityRouter from "./routes/userActivityRoutes";
import socialRoutes from "./routes/socialRoutes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { csrfOriginCheck } from "./middleware/csrfProtection";
import { logger } from "./utils";

dotenv.config();
requireEnv(["MONGODB_URI", "JWT_SECRET"]);

const port = process.env.PORT || 3000;
const app = express();

app.set("trust proxy", getTrustProxy());
app.use(helmet());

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
if (process.env.NODE_ENV === "production") {
    app.use(csrfOriginCheck(allowedOrigins));
}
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
    logger.info(`Server running on port : ${port}`);
})
