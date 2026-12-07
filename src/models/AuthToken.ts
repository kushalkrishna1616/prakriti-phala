import mongoose, { Schema, type InferSchemaType } from "mongoose";

const AuthTokenSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["email_verification", "password_reset"],
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, collection: "authTokens" }
);

export type AuthTokenDoc = InferSchemaType<typeof AuthTokenSchema>;

export const AuthTokenModel =
  (mongoose.models.AuthToken as mongoose.Model<AuthTokenDoc> | undefined) ||
  mongoose.model<AuthTokenDoc>("AuthToken", AuthTokenSchema);
