import "dotenv/config";
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) throw new Error("Set MONGODB_URI in .env.local");

const BoardSchema = new mongoose.Schema({ name: String, ownerId: String, members: [] });
const ColumnSchema = new mongoose.Schema({ boardId: mongoose.Schema.Types.ObjectId, title: String, position: Number, wipLimit: Number });
const CardSchema   = new mongoose.Schema({ boardId: mongoose.Schema.Types.ObjectId, columnId: mongoose.Schema.Types.ObjectId, title: String, description: String, position: Number, version: { type: Number, default: 0 }, tags: [], lockedBy: { type: String, default: null } });

const Board  = mongoose.models.Board  || mongoose.model("Board",  BoardSchema);
const Column = mongoose.models.Column || mongoose.model("Column", ColumnSchema);
const Card   = mongoose.models.Card   || mongoose.model("Card",   CardSchema);

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  await Promise.all([Board.deleteMany({}), Column.deleteMany({}), Card.deleteMany({})]);

  const board = await Board.create({ name: "SyncBoard Demo", ownerId: "seed-user", members: [] });

  const [todo, inprog, done] = await Column.insertMany([
    { boardId: board._id, title: "To Do",       position: 1000, wipLimit: null },
    { boardId: board._id, title: "In Progress", position: 2000, wipLimit: 3    },
    { boardId: board._id, title: "Done",        position: 3000, wipLimit: null },
  ]);

  await Card.insertMany([
    // To Do
    { boardId: board._id, columnId: todo._id, title: "Set up CI/CD pipeline",          description: "Configure GitHub Actions for lint + build on every PR.", position: 1000, tags: ["devops"] },
    { boardId: board._id, columnId: todo._id, title: "Write API documentation",        description: "Document all endpoints with request/response examples.",  position: 2000, tags: ["docs"] },
    { boardId: board._id, columnId: todo._id, title: "Add keyboard shortcuts",         description: "N for new card, E to edit, Delete to remove.",            position: 3000, tags: ["ux"] },
    { boardId: board._id, columnId: todo._id, title: "Mobile swipe navigation",        description: "Show one column at a time on screens < 768px.",           position: 4000, tags: ["mobile"] },
    // In Progress
    { boardId: board._id, columnId: inprog._id, title: "Implement optimistic updates", description: "Card moves instantly, reverts on failure.",               position: 1000, tags: ["core"] },
    { boardId: board._id, columnId: inprog._id, title: "Socket.io presence system",    description: "Broadcast join/leave and card lock events.",              position: 2000, tags: ["realtime"] },
    // Done
    { boardId: board._id, columnId: done._id, title: "Project scaffold",               description: "Next.js 16, Tailwind v4, shadcn/ui init.",                position: 1000, tags: ["setup"] },
    { boardId: board._id, columnId: done._id, title: "MongoDB schema design",          description: "Board, Column, Card models with indexes.",                position: 2000, tags: ["db"] },
    { boardId: board._id, columnId: done._id, title: "NextAuth v5 integration",        description: "GitHub + Google OAuth with session callbacks.",           position: 3000, tags: ["auth"] },
  ]);

  console.log(`\nSeeded board: ${board._id}`);
  console.log(`Open: http://localhost:3000/board/${board._id}`);
  await mongoose.disconnect();
}

seed().catch(console.error);
