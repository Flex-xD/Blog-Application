import User, { type IUser } from "../models/userModel";

/** Auth reads and writes, so the service can hold the rules only. */

export const findUserByEmailOrUsername = async ({
    email,
    username,
}: {
    email?: string;
    username?: string;
}): Promise<IUser | null> => User.findOne({ $or: [{ email }, { username }] });

export const createUser = async (user: Partial<IUser>): Promise<IUser> => User.create(user);
