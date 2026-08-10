import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { IGoogleLoginPayload, ILoginUser } from "./auth.interface";
import  { SignOptions } from "jsonwebtoken";
import config from "../../config";
import jwt from "jsonwebtoken";
import { jwtUtils } from "../../utils/jwt";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { googleClient } from "../../lib/googleAuth";
import { AuthProvider, Role } from "../../../generated/prisma/client";


const loginUser = async (payload: ILoginUser) => {
  const { email } = payload;
  const user = await prisma.user.findUniqueOrThrow({
    where: {
      email,
    },
  });
   if(user.status === "BANNED"){
            throw new Error("Your account has been blocked. Please contact support")
          }


  const isPasswordMatched = await bcrypt.compare(
    payload.password,
    user.password as string,
  );
  if (!isPasswordMatched) {
    throw new Error(" password is incorrect");
  }

  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

//   const accessToken = jwt.sign(
//     {
//       jwtPayload,
//     },
//     config.jwt_access_secret,
//     {
//       expiresIn: config.jwt_access_expires_in,
//     } as SignOptions,
//   );

const accessToken = jwtUtils.createToken(
  jwtPayload,
  config.jwt_access_secret,
  config.jwt_access_expires_in as SignOptions
);  

const refreshToken = jwtUtils.createToken(
  jwtPayload,
  config.jwt_refresh_secret,
  config.jwt_refresh_expires_in as SignOptions
);

//   const refreshToken = jwt.sign(
//     {
//       jwtPayload,
//     },
//     config.jwt_refresh_secret,
//     {
//       expiresIn: config.jwt_refresh_expires_in,
//     } as SignOptions,
//   );

  return { accessToken, refreshToken };
};

const googleLogin = async (payload: IGoogleLoginPayload) => {
  let googleIdTokenPayload: TokenPayload | null | undefined = null;
  try {
  
    const ticket = await googleClient.verifyIdToken({
      idToken: payload.idtoken,
      audience: config.google_client_id,
    });
    googleIdTokenPayload = ticket.getPayload();


  } catch (error) {
    console.error("Error verifying Google ID token:", error);
    throw new Error("Invalid Google ID token");
  }
  if (!googleIdTokenPayload) {
    throw new Error("Failed to retrieve Google ID token payload");
  }
  if(!googleIdTokenPayload.email){
    throw new Error("Google ID token payload does not contain an email");
  }
  if(!googleIdTokenPayload.name){
    throw new Error("Google ID token payload does not contain a name");
  }

  const ifCustomerExistsWithGoogleAuth = await prisma.user.findUnique({
    where: {
      email: googleIdTokenPayload.email,
      role : Role.CUSTOMER,
      googleId: googleIdTokenPayload.sub,
    },
  });

  let user = ifCustomerExistsWithGoogleAuth;
  if(!user){
    user = await prisma.user.create({
      data: {
        name: googleIdTokenPayload.name || "Google User",
        email: googleIdTokenPayload.email,
        role: Role.CUSTOMER,
        googleId: googleIdTokenPayload.sub,
        authProvider: AuthProvider.GOOGLE,
        
      }
    });
  }
  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };



const accessToken = jwtUtils.createToken(
  jwtPayload,
  config.jwt_access_secret,
  config.jwt_access_expires_in as SignOptions
);  

const refreshToken = jwtUtils.createToken(
  jwtPayload,
  config.jwt_refresh_secret,
  config.jwt_refresh_expires_in as SignOptions
);



  return { accessToken, refreshToken };


}


export const authService = {
  loginUser,
  googleLogin,
};
