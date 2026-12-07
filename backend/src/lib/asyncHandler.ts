import type { NextFunction, Request, RequestHandler, Response } from "express";

type AnyHandler<Req extends Request> = (
    req: Req,
    res: Response,
    next: NextFunction
) => unknown | Promise<unknown>;

/**
 * Wraps an async controller so a rejected promise reaches the error handler
 * instead of becoming an unhandled rejection with the request left hanging.
 *
 * Express 5 does forward async rejections on its own, but not synchronous
 * throws raised before the first `await`, and a wrapper makes the contract
 * explicit at every call site.
 */
export const asyncHandler = <Req extends Request = Request>(
    handler: AnyHandler<Req>
): RequestHandler => {
    return (req: Request, res: Response, next: NextFunction) => {
        let result: unknown;
        try {
            result = handler(req as Req, res, next);
        } catch (error) {
            return next(error);
        }
        Promise.resolve(result).catch(next);
    };
};
