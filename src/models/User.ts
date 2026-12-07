import mongoose, { Schema, type InferSchemaType } from "mongoose";

const AddressSchema = new Schema(
  {
    label: { type: String, trim: true, default: "Home" },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true, default: "" },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, match: /^\d{6}$/ },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const UserSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, default: null, select: false },
    name: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: null },
    role: {
      type: String,
      enum: ["customer", "staff", "admin", "owner"],
      default: "customer",
      required: true,
      index: true,
    },
    authProviders: {
      type: [String],
      default: ["credentials"],
    },
    emailVerified: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    addresses: { type: [AddressSchema], default: [] },
  },
  { timestamps: true, collection: "users" }
);

export type UserDoc = InferSchemaType<typeof UserSchema>;

export const UserModel =
  (mongoose.models.User as mongoose.Model<UserDoc> | undefined) ||
  mongoose.model<UserDoc>("User", UserSchema);
