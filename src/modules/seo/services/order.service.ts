import { HttpStatus } from "../../../core/http/httpStatus";
import { AppError } from "../../../core/middlewares/errorHandler";
import { AuthUser } from "../../../core/utils/getUserFromRequest";
import { CreatedOrder, Order, updatedOrder } from "../dtos/types/order";
import {
  approveOrderStatusRepository,
  createOrderRepository,
  deleteOrderRepository,
  getAllOrderByRequesterIdRepository,
  getAllOrderRepository,
  getOrderByIdRepository,
  updateOrderRepository,
  updateQualityStatusRepository,
} from "../repository/order.repository";

// -----------------------
// Create
// -----------------------
export const createOrderService = async (
  newOrder: CreatedOrder,
  userId: string
): Promise<number> => {
  return await createOrderRepository(newOrder, userId);
};

// -----------------------
// Get All
// -----------------------
export const getAllOrderService = async (
  page: number = 1,
  limit: number = 10,
  search?: any,
) => {
  const { data, total } = await getAllOrderRepository(page, limit, search);

  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
};

// -----------------------
// Get by Id
// -----------------------
export const getOrderByIdService = async (id: number): Promise<Order> => {
  const order = await getOrderByIdRepository(id);
  if (!order) throw new AppError("Order not found", HttpStatus.BAD_REQUEST);
  return order;
};

// -----------------------
// Update
// -----------------------
export const updateOrderService = async (
  id: number,
  updated: updatedOrder,
  user: AuthUser,
) => {
  const updatedOrder = await updateOrderRepository(id, updated, user);
  return updatedOrder;
};

// -----------------------
// Approve Order Status
// -----------------------
export const approveOrderStatusService = async (
  orderId: number,
  user: AuthUser,
  order_status: string = '',
  quality_status: string = '',
  acceptance_status: string = '',
) => {
  return await approveOrderStatusRepository(orderId, user, order_status, quality_status, acceptance_status);
};

export const updateQualityStatusService = async (
  orderId: number,
  user: AuthUser,
  quality_status: string
) => {
  return await updateQualityStatusRepository(orderId, user, quality_status);
};

// -----------------------
// Delete
// -----------------------
export const deleteOrderService = async (id: number, userId: string): Promise<void> => {
  const deleteOrder = await deleteOrderRepository(id, userId);
  if (!deleteOrder) {
    throw new AppError("Order not found", HttpStatus.BAD_REQUEST);
  }
};

// -----------------------
// Get all by requester ID
// -----------------------
export const getAllOrderByRequesterIdService = async (
  requesterId: string,
  page: number = 1,
  limit: number = 10,
  search?: any,
) => {
  try {
    const { data, total } = await getAllOrderByRequesterIdRepository(requesterId, page, limit, search);

    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      data: { orders: data },
      pagination: {
        total,
        totalPages,
        currentPage: page,
        limit,
        hasNext,
        hasPrevious,
      }
    };
  } catch (err) {
    // httpLogger.error(err)
    throw err;
  };
};
