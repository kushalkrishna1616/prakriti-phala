import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import mongoose from "mongoose";
import { lookupDeliveryPincode } from "../src/lib/shipping/pincode-service.ts";
import {
  buildInvalidPincodeResult,
  buildPincodeResultFromDirectory,
  isValidIndianPincodeFormat,
} from "../src/lib/shipping/pincode.ts";

const envPath = path.resolve(process.cwd(), ".env.local");
if (
  !process.env.MONGODB_URI &&
  fs.existsSync(envPath) &&
  typeof process.loadEnvFile === "function"
) {
  process.loadEnvFile(envPath);
}

const hasRealMongoUri = Boolean(
  process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes("<db_username>") &&
    !process.env.MONGODB_URI.includes("<db_password>")
);

describe("India Post PIN Code Formatting & State Classifier", () => {
  it("validates 6-digit Indian format strictly without prefix guessing", () => {
    assert.equal(isValidIndianPincodeFormat("560071"), true);
    assert.equal(isValidIndianPincodeFormat("000000"), false);
    assert.equal(isValidIndianPincodeFormat("123"), false);
    assert.equal(isValidIndianPincodeFormat("abcdef"), false);

    const okKa = buildPincodeResultFromDirectory({
      pincode: "560071",
      district: "Bengaluru Urban",
      state: "Karnataka",
    });
    assert.equal(okKa.serviceable, true);
    assert.equal(okKa.messageEn, "Delivery available in Bengaluru Urban, Karnataka.");

    const rejTs = buildPincodeResultFromDirectory({
      pincode: "500001",
      district: "Hyderabad",
      state: "Telangana",
    });
    assert.equal(rejTs.serviceable, false);
    assert.equal(
      rejTs.messageEn,
      "Sorry! We currently deliver only to Karnataka, Tamil Nadu and Andhra Pradesh."
    );

    const inv = buildInvalidPincodeResult("123");
    assert.equal(inv.serviceable, false);
    assert.equal(inv.messageEn, "Please enter a valid PIN code.");
  });
});

describe(
  "Live Indexed All-India PIN Code Directory Verification",
  { skip: !hasRealMongoUri },
  () => {
    after(async () => {
      await mongoose.disconnect();
    });

    it("verifies all 8 required test PIN codes against actual India Post directory data", async () => {
      // 1. 560071 — Karnataka — Accept
      const ka = await lookupDeliveryPincode("560071");
      assert.equal(ka.status, "serviceable");
      assert.equal(ka.serviceable, true);
      assert.equal(ka.state, "Karnataka");
      assert.ok(ka.district && ka.district.length > 0);
      assert.match(ka.messageEn, /^Delivery available in .+, Karnataka\.$/);

      // 2. 600001 — Tamil Nadu — Accept
      const tn = await lookupDeliveryPincode("600001");
      assert.equal(tn.status, "serviceable");
      assert.equal(tn.serviceable, true);
      assert.equal(tn.state, "Tamil Nadu");
      assert.equal(tn.district, "Chennai");
      assert.equal(tn.messageEn, "Delivery available in Chennai, Tamil Nadu.");

      // 3. 520001 — Andhra Pradesh — Accept
      const ap = await lookupDeliveryPincode("520001");
      assert.equal(ap.status, "serviceable");
      assert.equal(ap.serviceable, true);
      assert.equal(ap.state, "Andhra Pradesh");
      assert.equal(ap.district, "Krishna");
      assert.equal(ap.messageEn, "Delivery available in Krishna, Andhra Pradesh.");

      // 4. 500001 — Telangana — Reject
      const tsPin = await lookupDeliveryPincode("500001");
      assert.equal(tsPin.exists, true);
      assert.equal(tsPin.status, "unsupported");
      assert.equal(tsPin.serviceable, false);
      assert.equal(tsPin.state, "Telangana");
      assert.equal(
        tsPin.messageEn,
        "Sorry! We currently deliver only to Karnataka, Tamil Nadu and Andhra Pradesh."
      );

      // 5. 682001 — Kerala — Reject
      const kl = await lookupDeliveryPincode("682001");
      assert.equal(kl.exists, true);
      assert.equal(kl.status, "unsupported");
      assert.equal(kl.serviceable, false);
      assert.equal(kl.state, "Kerala");
      assert.equal(
        kl.messageEn,
        "Sorry! We currently deliver only to Karnataka, Tamil Nadu and Andhra Pradesh."
      );

      // 6. 110001 — Delhi — Reject
      const dl = await lookupDeliveryPincode("110001");
      assert.equal(dl.exists, true);
      assert.equal(dl.status, "unsupported");
      assert.equal(dl.serviceable, false);
      assert.equal(dl.state, "Delhi");
      assert.equal(
        dl.messageEn,
        "Sorry! We currently deliver only to Karnataka, Tamil Nadu and Andhra Pradesh."
      );

      // 7. 000000 — Invalid — Reject
      const zero = await lookupDeliveryPincode("000000");
      assert.equal(zero.status, "invalid");
      assert.equal(zero.serviceable, false);
      assert.equal(zero.messageEn, "Please enter a valid PIN code.");

      // 8. 123 — Invalid — Reject
      const shortPin = await lookupDeliveryPincode("123");
      assert.equal(shortPin.status, "invalid");
      assert.equal(shortPin.serviceable, false);
      assert.equal(shortPin.messageEn, "Please enter a valid PIN code.");
    });
  }
);
