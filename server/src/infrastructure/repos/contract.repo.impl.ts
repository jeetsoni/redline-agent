import { Contract } from "../../domain/entities/contract";
import { ContractRepo } from "../../domain/interfaces/repos";
import { ContractModel } from "../db/models";

type ContractDoc = {
  _id: unknown;
  title: string;
  sourceType: Contract["sourceType"];
  clauses: Contract["clauses"];
  createdAt: Date;
};

function toEntity(doc: ContractDoc): Contract {
  return {
    id: String(doc._id),
    title: doc.title,
    sourceType: doc.sourceType,
    clauses: doc.clauses.map((c) => ({ index: c.index, heading: c.heading, text: c.text })),
    createdAt: doc.createdAt,
  };
}

export class MongoContractRepo implements ContractRepo {
  async create(input: Omit<Contract, "id" | "createdAt">): Promise<Contract> {
    const doc = await ContractModel.create(input);
    // Timestamps exist at runtime; Mongoose's toObject() typing omits them.
    return toEntity(doc.toObject() as unknown as ContractDoc);
  }

  async findById(id: string): Promise<Contract | null> {
    const doc = await ContractModel.findById(id).lean<ContractDoc>();
    return doc ? toEntity(doc) : null;
  }

  async list(): Promise<Contract[]> {
    const docs = await ContractModel.find().sort({ createdAt: -1 }).limit(50).lean<ContractDoc[]>();
    return docs.map(toEntity);
  }
}
