const newrelic = require('newrelic');
const { safeStringify } = require('../helpers/helperFunctions');

const errorLogger = (err, req, res, next) => {
  if (err) {
    if (![200, 201, 202].includes(err.status)) {
      newrelic.noticeError(err);
    }
  }
  next(err);
};

const responseLogger = (req, res, next) => {
  const send = res.send;
  res.send = function (body) {
    if (![200, 201, 202].includes(res.statusCode)) {
      newrelic.noticeError(new Error(safeStringify(body)));
      console.log(new Error(safeStringify(body)));
    }
    send.call(this, body);
  };
  next();
};

module.exports = { errorLogger, responseLogger };
