import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../../../core/types/api.type";
import { getUserFromRequest, getUserIdFromRequest } from "../../../core/utils/getUserFromRequest";
import { HttpStatus } from "../../../core/http/httpStatus";
import { baseFindById } from "../../../core/utils/baseRepository";
import { AppError } from "../../../core/middlewares/errorHandler";
import { Role } from "../../../core/constants/role";
import { CreateOrderSchema } from "../dtos/validators/order.schema";
import { updatedOrder } from "../dtos/types/order";
import {
  approveOrderStatusService,
  createOrderService,
  deleteOrderService,
  getAllOrderByRequesterIdService,
  getAllOrderService,
  getOrderByIdService,
  updateOrderService,
  updateQualityStatusService,
} from "../services/order.service";
import { isValidDateParams } from "../../../core/utils/dateFormat";


// -----------------------
// Create
// -----------------------
export const createOrderController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // 1️⃣ Get user ID from token
    const userId = getUserIdFromRequest(req);
    if (!userId) 
      throw new AppError("Create order failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // 2️⃣ Validate request body
    const parsed = CreateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(", "),
        errors: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      });
    }

    const newOrder = parsed.data;

    // 3️⃣ Call service to insert order
    try {
      const insertId = await createOrderService(newOrder, userId);
      
      if (insertId) {
        const requester = await baseFindById('user', parsed.data.requester_id, ['name'], 'crmDB');
        req.io.emit('ordersUpdate', { 
          action: 'INSERT', 
          message: `New order requested from ${requester.name} has been created!` 
        });
      };

      return res.status(HttpStatus.CREATED).json({
        success: true,
        message: "Order created successfully",
        data: { id: insertId },
      });
    } catch (err: any) {
      throw err;
    }
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get All
// -----------------------
export const getAllOrderController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Order fetch failed"

    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const serviceProvider =
      typeof req.query.serviceProvider === "string" ? req.query.serviceProvider : undefined;
    const orderType =
      typeof req.query.orderType === "string" ? req.query.orderType : undefined;
    const domainName =
      typeof req.query.domainName === "string" ? req.query.domainName : undefined;
    const requester =
      typeof req.query.requester === "string" ? req.query.requester : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getAllOrderService(page, limit, { status, serviceProvider, orderType, domainName, requester, creator, startDate, endDate });

    const orders = { orders: result.data };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Order retrieved successfully",
      data: orders,
      pagination: result.pagination,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get By Id
// -----------------------
export const getOrderByIdController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Get order by ID failed", HttpStatus.BAD_REQUEST, "Order ID is required and must be a positive number");

    const order = await getOrderByIdService(id);
    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Order retrieved successfully",
      data: order,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Update
// -----------------------
export const updateOrderController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Update order failed", HttpStatus.BAD_REQUEST, "Order ID is required and must be a positive number");

    // 1️⃣ Get user ID from token
    const user = getUserFromRequest(req);
    if (!user) 
      throw new AppError("Update order failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const order = await baseFindById('orders', id, ['order_status'], 'seoDB');
    if (!order) throw new AppError(`Order id ${id} not found`, HttpStatus.BAD_REQUEST)

    const updatedData: updatedOrder = req.body;
    
    const updatedOrder = await updateOrderService(id, updatedData, user);

    if (updatedOrder && updatedData.order_status) {
      if (order.order_status != updatedOrder.order_status) {
        const editor = await baseFindById('user', user.id, ['name'], 'crmDB');
        req.io.emit('ordersUpdate', { 
          action: 'UPDATE', 
          message: `Order ID ${updatedOrder.id} updated status from ${order.order_status} to ${updatedOrder.order_status} by ${editor.name}` 
        });
      };
    };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Order updated successfully",
      data: updatedOrder,
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Approve Order Status
// -----------------------
export const approveOrderStatusController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // Extract user ID from token
    const user = getUserFromRequest(req);
    if (!user) 
      throw new AppError("Approve order status failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    if (
      ![Role.MANAGER, Role.LEAD_SEO, Role.LEAD_CRM, Role.LEAD_TELESALES, Role.LEAD_DEV].includes(user.role.toLowerCase() as Role)
    ) throw new AppError("Access denied. Only manager and leader can access", HttpStatus.FORBIDDEN);

    // Validate params and body
    const orderId = Number(req.params.id);
    if (!orderId || orderId <= 0) 
      throw new AppError("Approve order failed", HttpStatus.BAD_REQUEST, "Order ID is required and must be a positive number");

    const order_status = req.body?.order_status || '';
    const quality_status = req.body?.quality_status || '';
    const acceptance_status = req.body?.acceptance_status || '';

    if (!order_status && !quality_status && !acceptance_status) throw new AppError("A Status is required", HttpStatus.BAD_REQUEST);

    const order = await baseFindById('orders', orderId, ['order_status', 'quality_status', 'acceptance_status'], 'seoDB');
    if (!order) throw new AppError(`Order id ${orderId} not found`, HttpStatus.BAD_REQUEST)

    // Update order status
    const result = await approveOrderStatusService(orderId, user, order_status, quality_status, acceptance_status);
    const editor = await baseFindById('user', user.id, ['name'], 'crmDB');

    if (result && order_status) {
      if (order.order_status != order_status) {       
        req.io.emit('ordersUpdate', { 
          action: 'UPDATE', 
          message: `Order ID ${orderId} updated status from ${order.order_status} to ${order_status} by ${editor.name}` 
        });
      };
    };

    if (result && quality_status) {
      if (order.order_status != order_status) {
        req.io.emit('ordersUpdate', { 
          action: 'UPDATE', 
          message: `Order ID ${orderId} updated quality status from ${order.quality_status} to ${quality_status} by ${editor.name}` 
        });
      };
    };

    if (result && acceptance_status) {
      if (order.order_status != order_status) {
        req.io.emit('ordersUpdate', { 
          action: 'UPDATE', 
          message: `Order ID ${orderId} updated acceptance status from ${order.acceptance_status} to ${acceptance_status} by ${editor.name}` 
        });
      };
    };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: `Order updated successfully`,
      data: result,
    });
  } catch (err: any) {
    next(err);
  }
};

// -----------------------
// Delete
// -----------------------
export const deleteOrderController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {

    const userId = getUserIdFromRequest(req);
    if (!userId) throw new AppError("Upload call Failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    const id = Number(req.params.id);
    if (!id || id <= 0) 
      throw new AppError("Delete order failed", HttpStatus.BAD_REQUEST, "Order ID is required and must be a positive number");

    await deleteOrderService(id, userId);

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (err: any) {
    next(err);
  };
};

// -----------------------
// Get by requester ID
// -----------------------
export const getAllOrderByRequesterIDController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    const failedMessage = "Order fetch failed"
    const requesterId = req.params.requesterId as string || '';
    const user = getUserIdFromRequest(req);
    if (!user) throw new AppError(failedMessage, HttpStatus.UNAUTHORIZED, "Unauthorized");

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const serviceProvider =
      typeof req.query.serviceProvider === "string" ? req.query.serviceProvider : undefined;
    const orderType =
      typeof req.query.orderType === "string" ? req.query.orderType : undefined;
    const domainName =
      typeof req.query.domainName === "string" ? req.query.domainName : undefined;
    const requester =
      typeof req.query.requester === "string" ? req.query.requester : undefined;
    const creator =
      typeof req.query.creator === "string" ? req.query.creator : undefined;

    // Validate page and limit
    if (isNaN(page) || isNaN(limit) || page <= 0 || limit <= 0) 
        throw new AppError(failedMessage, HttpStatus.BAD_REQUEST, "Page and limit must be positive integers.");

    isValidDateParams(startDate, endDate, failedMessage);

    const result = await getAllOrderByRequesterIdService(requesterId, page, limit, { status, serviceProvider, orderType, domainName, requester, creator, startDate, endDate });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: "Orders fetched successfully",
      data: result.data,
      pagination: result.pagination
    });
  } catch (err: any) {
    next(err); 
  };
};

// -----------------------
// Approve Quality Status
// -----------------------
export const updateQualityStatusController = async (
  req: Request,
  res: Response<ApiResponse<any>>,
  next: NextFunction
) => {
  try {
    // Extract user ID from token
    const user = getUserFromRequest(req);
    if (!user) 
      throw new AppError("Approve quality status failed", HttpStatus.UNAUTHORIZED, "Unauthorized");

    // Validate params and body
    const orderId = Number(req.params.id);
    if (!orderId || orderId <= 0) 
      throw new AppError("Approve order quality status failed", HttpStatus.BAD_REQUEST, "Order ID is required and must be a positive number");

    const { quality_status } = req.body;

    if (!quality_status) throw new AppError("Quality status is required", HttpStatus.BAD_REQUEST);
  
    const order = await baseFindById('orders', orderId, ['quality_status'], 'seoDB');
    if (!order) throw new AppError(`Order id ${orderId} not found`, HttpStatus.NOT_FOUND)

    // Update order status
    const result = await updateQualityStatusService(orderId, user, quality_status);

    if (result && quality_status) {
      if (order.quality_status != quality_status) {
        const editor = await baseFindById('user', user.id, ['name'], 'crmDB');
        req.io.emit('ordersUpdate', { 
          action: 'UPDATE', 
          message: `Order ID ${orderId} updated quality status from ${order.quality_status} to ${quality_status} by ${editor.name}` 
        });
      };
    };

    return res.status(HttpStatus.OK).json({
      success: true,
      message: `Quality status updated to '${quality_status}' successfully`,
      data: result,
    });
  } catch (err: any) {
    next(err);
  };
};
