import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { handleContactRequest } from "./contact-api.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ses = new SESv2Client({});
const ssm = new SSMClient({});

let cachedSecret;

async function getTurnstileSecret() {
  if (cachedSecret !== undefined) return cachedSecret;
  const paramName = process.env.TURNSTILE_SECRET_PARAM;
  if (!paramName) {
    cachedSecret = "";
    return cachedSecret;
  }
  const out = await ssm.send(
    new GetParameterCommand({ Name: paramName, WithDecryption: true })
  );
  cachedSecret = out.Parameter?.Value || "";
  return cachedSecret;
}

const runtimeServices = {
  now: () => Math.floor(Date.now() / 1000),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "https://gmoriki.com")
    .split(/[|,\s]+/)
    .map(s => s.trim())
    .filter(Boolean),
  maxPerHour: Number(process.env.MAX_PER_HOUR || 10),
  localTrial: false,

  async checkRateLimit(pk, maxCount, ttl) {
    try {
      await ddb.send(
        new UpdateCommand({
          TableName: process.env.TABLE_NAME,
          Key: { pk },
          UpdateExpression:
            "SET #n = if_not_exists(#n, :zero) + :one, #ttl = :ttl",
          ConditionExpression: "attribute_not_exists(#n) OR #n < :max",
          ExpressionAttributeNames: { "#n": "n", "#ttl": "ttl" },
          ExpressionAttributeValues: {
            ":zero": 0,
            ":one": 1,
            ":max": maxCount,
            ":ttl": ttl,
          },
        })
      );
      return true;
    } catch (err) {
      if (err?.name === "ConditionalCheckFailedException") return false;
      throw err;
    }
  },

  async verifyTurnstile(token, remoteip) {
    const secret = await getTurnstileSecret();
    if (!secret) return false;
    if (!token) return false;
    const body = new URLSearchParams({ secret, response: token, remoteip });
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
      }
    );
    if (!res.ok) return false;
    const json = await res.json();
    return Boolean(json.success);
  },

  async saveInquiry(record) {
    await ddb.send(
      new PutCommand({
        TableName: process.env.TABLE_NAME,
        Item: record,
        ConditionExpression: "attribute_not_exists(pk)",
      })
    );
  },

  async sendMail({ replyTo, subject, text, html }) {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: process.env.FROM_EMAIL,
        Destination: { ToAddresses: [process.env.TO_EMAIL] },
        ReplyToAddresses: [replyTo],
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: "UTF-8" },
            Body: {
              Text: { Data: text, Charset: "UTF-8" },
              Html: { Data: html, Charset: "UTF-8" },
            },
          },
        },
      })
    );
  },
};

export const handler = async event =>
  handleContactRequest(event, runtimeServices);
