import mongoose from "mongoose";

const BoardSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, trim: true, maxlength: 100 },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    slug:    { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

BoardSchema.index({ ownerId: 1, createdAt: -1 });

export default mongoose.models.Board || mongoose.model("Board", BoardSchema);
