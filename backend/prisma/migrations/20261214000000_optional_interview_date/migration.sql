-- The interview (formerly "recruitment") date is optional, because HR does not
-- always remember it when an employee is added later.
ALTER TABLE "employees" ALTER COLUMN "recruitmentDate" DROP NOT NULL;
