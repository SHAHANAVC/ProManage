import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
});

/**
 * Atomically retrieves the next sequence integer for a given sequence key.
 * Uses atomic MongoDB $inc operator to eliminate concurrency race conditions.
 *
 * @param {string} sequenceName - Identifier for the counter (e.g. 'TRY26', 'NEX26', 'ACIT26', 'KTU-2026')
 * @param {number} [initialSeq=0] - Optional seed sequence if initializing
 * @returns {Promise<number>} - Next unique sequence integer
 */
counterSchema.statics.getNextSequence = async function (sequenceName, initialSeq = 0) {
  const result = await this.findByIdAndUpdate(
    sequenceName,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return result.seq;
};

const Counter = mongoose.model("Counter", counterSchema);

export default Counter;
