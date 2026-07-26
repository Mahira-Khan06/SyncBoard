import mongoose from "mongoose";

const CardSchema = new mongoose.Schema(
  {
    boardId:  { type: mongoose.Schema.Types.ObjectId, ref: "Board", required: true, index: true },
    columnId: { type: mongoose.Schema.Types.ObjectId, ref: "Column", required: true },
    title:       { type: String, required: true, trim: true, maxlength: 500 },
    description: { type: String, default: "", maxlength: 5000 },
    position:    { type: Number, required: true },
    version:     { type: Number, default: 0 },  // incremented on every write
    lockedBy:    { type: String, default: null }, // userId string or null
    tags:        [{ type: String, trim: true, maxlength: 40 }],
    assigneeId:  { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    dueDate:     { type: Date, default: null },
  },
  { timestamps: true }
);

CardSchema.index({ boardId: 1, columnId: 1, position: 1 });
CardSchema.index({ _id: 1, version: 1 });

export default mongoose.models.Card || mongoose.model("Card", CardSchema);
