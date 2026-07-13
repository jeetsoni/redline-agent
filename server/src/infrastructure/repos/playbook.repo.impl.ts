import { Playbook } from "../../domain/entities/playbook";
import { PlaybookRepo } from "../../domain/interfaces/repos";
import { PlaybookModel } from "../db/models";

type PlaybookDoc = {
  _id: unknown;
  name: string;
  description: string;
  perspective: string;
  rules: Playbook["rules"];
  createdAt: Date;
};

function toEntity(doc: PlaybookDoc): Playbook {
  return {
    id: String(doc._id),
    name: doc.name,
    description: doc.description,
    perspective: doc.perspective,
    rules: doc.rules.map((r) => ({
      id: r.id,
      category: r.category,
      title: r.title,
      severity: r.severity,
      requirement: r.requirement,
      fallback: r.fallback,
      mustExist: r.mustExist,
    })),
    createdAt: doc.createdAt,
  };
}

export class MongoPlaybookRepo implements PlaybookRepo {
  async create(input: Omit<Playbook, "id" | "createdAt"> & { isDefault?: boolean }): Promise<Playbook> {
    const doc = await PlaybookModel.create(input);
    return toEntity(doc.toObject() as unknown as PlaybookDoc);
  }

  async findById(id: string): Promise<Playbook | null> {
    const doc = await PlaybookModel.findById(id).lean<PlaybookDoc>();
    return doc ? toEntity(doc) : null;
  }

  async findDefault(): Promise<Playbook | null> {
    const doc = await PlaybookModel.findOne({ isDefault: true }).lean<PlaybookDoc>();
    return doc ? toEntity(doc) : null;
  }

  async list(): Promise<Playbook[]> {
    const docs = await PlaybookModel.find().sort({ createdAt: 1 }).lean<PlaybookDoc[]>();
    return docs.map(toEntity);
  }
}
