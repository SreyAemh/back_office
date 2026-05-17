import { Request, Response, NextFunction } from "express";
import { HttpStatus } from "../httpStatus";
import { getUserFromRequest } from "../../utils/getUserFromRequest";
import { activeCronJobs } from "../../tasks";
import { Role } from "../../constants/role";


// -----------------------
// Get cron list
// -----------------------
export const getCronListRoute = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
    try {

        // Get user from token
        const user = getUserFromRequest(req);
        if (!user) {
            return res.status(HttpStatus.UNAUTHORIZED).json({
                message: "Request cron list failed",
                errors: "Unauthorized"
            });
        };

        if (![Role.ADMIN, Role.MANAGER].includes(user.role))  {
            return res.status(HttpStatus.FORBIDDEN).json({
                    message: "Request cron list failed",
                    errors: "You don't have right to access this route"
                });
        };

        const jobsInfo: any = [];

        // Iterate over the stored Map
        activeCronJobs.forEach((schedulerWrapper, jobName) => {
            const jobInstance = schedulerWrapper.job; 

            if (jobInstance) {
                // Get the *next* single date using nextDates(1) which returns an array
                const nextDatesArray = jobInstance.nextDates(1);
                let nextExecutionTime = 'No future execution scheduled';

                // Check if the array is not empty and convert the first element to a Date object
                if (nextDatesArray && nextDatesArray.length > 0) {
                
                    try {
                        // Try accessing directly or using .toJSDate() if it's a Luxon/Moment object
                        nextExecutionTime = nextDatesArray[0].toDate ? nextDatesArray[0].toDate() : new Date(nextDatesArray[0]);
                    } catch (e) {
                        // Fallback if conversion fails
                        nextExecutionTime = 'Error determining next execution time';
                    }
                }
                
                jobsInfo.push({
                    name: jobName,
                    taskDisplayName: schedulerWrapper.taskName,
                    running: jobInstance.running,
                    lastExecution: jobInstance.lastExecutionDate || 'Has not run yet', 
                    nextExecution: nextExecutionTime,
                    cronTime: jobInstance.cronTime.source,
                    cronTimeZone: jobInstance.cronTime.timeZone,
                    taskStatus: jobInstance._isActive ? 'Active' : 'Inactive'
                });
            };
        });

        return res.status(HttpStatus.OK).json({
            message: 'List of all active Cron Jobs',
            count: activeCronJobs.size,
            jobs: jobsInfo
        });
    } catch (err: any) {
        next(err);
    };
};
