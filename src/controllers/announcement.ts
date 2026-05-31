import { StatusCodes } from "http-status-codes";
import { Request, Response } from "express";
import customAPIErrors from "../errors/customError";
import { CustomerRequestInterface } from "../middleware/auth.middleware";
import Announcement from "../models/announcement";
import { sentEmail } from "../utils/mailTransporter";
import axios from "axios";
import { config } from "../config/config";
import { dateFormatter } from "../utils/utils";

export const createAnnouncement = async (req: Request, res: Response) => {
	const { userId, token } = (req as CustomerRequestInterface).user;

	const announcement = new Announcement({
		userId,
		content: req.body.content,
		date: req.body.date,
		endDate: req.body.endDate,
		title: req.body.title,
	});

	await announcement.save();

	// Optionally add to calendar — non-critical, don't fail the request if this errors
	if (req.body.addToCalender === "yes") {
		try {
			await axios.post(
				`${config.baseUrl}/api/v1/event`,
				{
					title: req.body.title,
					description: req.body.content,
					start: req.body.date,
					end: req.body.endDate,
					type: "announcement",
				},
				{
					headers: { Authorization: `Bearer ${token}` },
				}
			);
		} catch (error) {
			// Non-fatal: log and continue — announcement was already saved
			console.error("Failed to add announcement to calendar:", error);
		}
	}

	// Send notification to all users — non-critical
	try {
		await axios.post(`${config.baseUrl}/api/v1/notification`, {
			message: `New announcement: <strong>${req.body.title}</strong> on ${dateFormatter(req.body.date)}`,
			link: `/announcement`,
			type: "announcement",
			userId,
		});
	} catch (error) {
		console.error("Failed to send notification for announcement:", error);
	}

	// Email all employees — non-critical
	try {
		const employees = await axios.get(`${config.baseUrl}/api/v1/employee`, {
			headers: { Authorization: `Bearer ${token}` },
		});
		employees.data.data.forEach((employee: any) => {
			if (employee.email) {
				sentEmail(employee.email, req.body.content, req.body.title);
			}
		});
	} catch (error) {
		console.error("Failed to email employees for announcement:", error);
	}

	res.status(StatusCodes.CREATED).json({ message: "Announcement created successfully" });
};

export const getAllAnnouncements = async (req: Request, res: Response) => {
	const { date, endDate } = req.query;
	const { token } = (req as CustomerRequestInterface).user;
	const filter: any = {};

	if (date && endDate) {
		filter.date = { $gte: date, $lte: endDate };
	}

	const allAnnouncements = await Announcement.find(filter).sort({ date: -1 });

	const announcements = await Promise.all(
		allAnnouncements.map(async (announcement) => {
			try {
				const { data } = await axios.get(
					`${config.baseUrl}/api/v1/user/information/${announcement.userId}`,
					{ headers: { Authorization: `Bearer ${token}` } }
				);
				const employee = data.data;
				return {
					...announcement.toJSON(),
					employeeName: employee?.name ?? "Unknown",
					employeePosition: employee?.position ?? "Unknown",
				};
			} catch (error) {
				// Don't throw — return announcement with unknown employee info
				console.error(`Failed to fetch employee for announcement ${announcement._id}:`, error);
				return {
					...announcement.toJSON(),
					employeeName: "Unknown",
					employeePosition: "Unknown",
				};
			}
		})
	);

	res.status(StatusCodes.OK).json({ announcements });
};

export const getAnnouncement = async (req: Request, res: Response) => {
	const { announcementId } = req.params;
	const { token } = (req as CustomerRequestInterface).user;

	const announcementData = await Announcement.findById(announcementId);

	if (!announcementData) {
		throw new customAPIErrors("Announcement not found", StatusCodes.NOT_FOUND);
	}

	try {
		const { data } = await axios.get(
			`${config.baseUrl}/api/v1/user/information/${announcementData.userId}`,
			{ headers: { Authorization: `Bearer ${token}` } }
		);
		const employeeData = data.data;

		const announcement = {
			...announcementData.toJSON(),
			employeeName: employeeData?.name ?? "Unknown",
			employeePosition: employeeData?.position ?? "Unknown",
		};

		res.status(StatusCodes.OK).json({ announcement });
	} catch (error: any) {
		// Return announcement without employee data rather than 404
		res.status(StatusCodes.OK).json({
			announcement: {
				...announcementData.toJSON(),
				employeeName: "Unknown",
				employeePosition: "Unknown",
			},
		});
	}
};

export const updateAnnouncement = async (req: Request, res: Response) => {
	const { announcementId } = req.params;

	const announcement = await Announcement.findById(announcementId);

	if (!announcement) {
		throw new customAPIErrors("Announcement not found", StatusCodes.NOT_FOUND);
	}

	announcement.content = req.body.content;
	announcement.endDate = req.body.endDate;
	announcement.title = req.body.title;
	announcement.updatedAt = new Date();

	await announcement.save();

	// Notify all users — non-critical
	try {
		await axios.post(`${config.baseUrl}/api/v1/notification`, {
			message: `Announcement updated: <strong>${req.body.title}</strong>`,
			link: `/announcement`,
			type: "announcement",
		});
	} catch (error) {
		console.error("Failed to send update notification:", error);
	}

	res.status(StatusCodes.OK).json({ message: "Announcement updated successfully" });
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
	const { announcementId } = req.params;

	const announcement = await Announcement.findOneAndDelete({ _id: announcementId }) as any;

	if (!announcement) {
		throw new customAPIErrors("Announcement not found", StatusCodes.NOT_FOUND);
	}

	// Notify all users — non-critical
	try {
		await axios.post(`${config.baseUrl}/api/v1/notification`, {
			message: `Announcement deleted: <strong>${announcement.title}</strong>`,
			link: `/announcement`,
			type: "announcement",
		});
	} catch (error) {
		console.error("Failed to send deletion notification:", error);
	}

	res.status(StatusCodes.OK).json({ message: "Announcement deleted successfully" });
};
