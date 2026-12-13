
const jwt = require('jsonwebtoken');
const fetch = require('node-fetch');

// public key's URL: AZAUTH_PUBLIC_KEY_URL env var, unset = as before
const PUBLIC_KEY_URL = process.env.AZAUTH_PUBLIC_KEY_URL || 'https://auth.azjs.io/api/publicKey';

let authrizedCallbakcURL;
let publicKey;
init()
function auth(req, res, next){
    if (!req.query.prof) return next();
    if (!publicKey) { // no public key loaded: no sign-in
        console.log("ERROR no public key, sign-in refused")
        return next();
    }

    // RSA signatures only: a key that isn't a public key is never used as an HMAC secret
    jwt.verify(req.query.prof, publicKey, { algorithms: ['RS256', 'RS384', 'RS512'] }, function(err, decoded) {
            if(err){
                console.log(err);
                return next();
            }
            if(!decoded.data){
                console.log("no decoded data for JWT")
                return next();

            }

            if (!authrizedCallbakcURL){
                console.log("ERROR origin not defined please use setOrigin()")
                return next();

            }

            const myURL = new URL(decoded?.data?.azCallBackUrl);


            if (authrizedCallbakcURL instanceof RegExp){
                if (!authrizedCallbakcURL.test(myURL.host)){
                    console.log(`ERROR ${myURL.host} is not permited by origin ${authrizedCallbakcURL}`)
                    return next();
                }

            }else if (authrizedCallbakcURL != myURL.host){
                    console.log(`ERROR ${myURL.host} is not permited by origin ${authrizedCallbakcURL}`)
                    return next();
            }


            //const re = new RegExp(authrizedCallbakcURL);


            req.azAuth=decoded
            if (req.session){
                req.session.azAuth=decoded;
            }
            next();
    })
}


async function init(){

    publicKey=await (await fetch(PUBLIC_KEY_URL)).text();
}

function setOrigin(origin){
    authrizedCallbakcURL=origin;
}
module.exports.auth=auth;
module.exports.setOrigin=setOrigin;
