export function getDatabaseConnection(environment = process.env) {
  const connectionString = environment.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for this database command.");
  }

  let url;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL.");
  }

  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error(
      "DATABASE_URL must use the postgres:// or postgresql:// scheme.",
    );
  }

  const params = url.searchParams;
  const host = params.get("host") || url.hostname;
  const database = decodeURIComponent(url.pathname.replace(/^\/+/u, ""));
  if (!host || !database) {
    throw new Error(
      "DATABASE_URL must include a database host and database name.",
    );
  }

  const pgEnvironment = {
    PGHOST: host,
    PGPORT: url.port || params.get("port") || "5432",
    PGDATABASE: database,
    PGSSLMODE: params.get("sslmode") || "prefer",
  };
  if (url.username) pgEnvironment.PGUSER = decodeURIComponent(url.username);
  if (url.password) pgEnvironment.PGPASSWORD = decodeURIComponent(url.password);

  const parameterEnvironment = {
    sslcert: "PGSSLCERT",
    sslkey: "PGSSLKEY",
    sslrootcert: "PGSSLROOTCERT",
    connect_timeout: "PGCONNECT_TIMEOUT",
    application_name: "PGAPPNAME",
    options: "PGOPTIONS",
  };
  for (const [parameter, variable] of Object.entries(parameterEnvironment)) {
    const value = params.get(parameter);
    if (value) pgEnvironment[variable] = value;
  }

  return {
    environment: pgEnvironment,
    target: `${host}:${pgEnvironment.PGPORT}/${database}`,
  };
}
