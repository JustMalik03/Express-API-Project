const jwt = require("jsonwebtoken")

const authenticate = (req, res, next) => {
    const tokenBearer = req.headers["authorization"]
    let error;

    if(!tokenBearer){
        error = new Error("No token provided")
        error.statusCode = 403
        throw error;
    }

    const token = tokenBearer.split(" ")[1];

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if(err){
            error = new Error("Invalid or expired token");
            error.statusCode = 401;
            throw error;
        }
        req.user = decoded
        next();
    })
}

module.exports = authenticate;