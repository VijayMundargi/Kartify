const errorMiddleware = (err, req, res, next) => {

    // Duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern)[0];

        logger.warn({
            message: `${field} already exists`,
            field,
            value: err.keyValue[field],
        });

        return res.status(409).json({
            success: false,
            message: `${field.toUpperCase()} already exists`,
        });
    }

    logger.error(err);

    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
};

export default errorMiddleware;