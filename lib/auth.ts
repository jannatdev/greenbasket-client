import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";


const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db("green_basket");
export const auth = betterAuth({

   emailAndPassword: { 
    enabled: true,
    // GreenBasket requires at least 6 characters (matches the
    // password rules shown on the Register page).
    minPasswordLength: 6,
  },

    user: {
    additionalFields: {
      role: {
        type: ["normal-user", "store-manager"],
        required: false,
        defaultValue: "normal-user",
        input: true,
      },
    },
  },
    trustedOrigins: [
    // Origins are matched without a path, so no trailing slash here —
    // `https://host/` never equals the request origin `https://host`.
    "http://localhost:3000",
    "https://greenbasket-client-olive.vercel.app",
  ],

  
   socialProviders: {
        google: { 
            clientId: process.env.GOOGLE_CLIENT_ID as string, 
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string, 
        }, 
    },
  database: mongodbAdapter(db, {
    client,
  }),
  /**
   * Server-side role validation: never trust the role sent by the
   * client. Anything outside the allowed enum falls back to the
   * default role, so a self-registered user can never become admin.
   */
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const allowedRoles = ["normal-user", "store-manager"];
          const role =
            typeof user.role === "string" && allowedRoles.includes(user.role)
              ? user.role
              : "normal-user";
          return { data: { ...user, role } };
        },
      },
    },
  },
});