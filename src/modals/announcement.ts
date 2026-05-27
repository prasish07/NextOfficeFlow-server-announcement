import mongoose from "mongoose";

interface IAnnouncement extends mongoose.Document {
	userId: mongoose.Types.ObjectId;
	content: string;
	date: Date;
	title: string;
	endDate: Date;
	createdAt: Date;
	updatedAt: Date;
	eventId: string;
}

const announcementSchema = new mongoose.Schema({
	userId: {
		type: mongoose.Schema.Types.ObjectId,
		ref: "User",
		required: true,
	},
	content: { type: String, required: true },
	date: { type: Date, required: true },
	title: { type: String, required: true },
	endDate: { type: Date },       // Fixed: was String, now Date
	createdAt: { type: Date, default: Date.now },
	updatedAt: { type: Date, default: Date.now },
	eventId: { type: String },
});

const Announcement = mongoose.model<IAnnouncement>(
	"Announcement",
	announcementSchema
);

export default Announcement;
