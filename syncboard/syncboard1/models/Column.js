import mongoose from "mongoose";

const ColumnSchema = new mongoose.Schema(
  {
    boardId:  { type: mongoose.Schema.Types.ObjectId, ref: "Board", required: true, index: true },
    title:    { type: String, required: true, trim: true, maxlength: 80 },
    position: { type: Number, required: true },
    wipLimit: { type: Number, default: null, min: 1 },
    color:    { type: String, default: null },
  },
  { timestamps: true }
);

ColumnSchema.index({ boardId: 1, position: 1 });

export default mongoose.models.Column || mongoose.model("Column", ColumnSchema);
