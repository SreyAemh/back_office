import {
  assignDomainRepository,
  createDomainRepository,
  deleteDomainRepository,
  getAllDomainRepository,
  getDomainByGroupUserRepository,
  getDomainByIdRepository,
  getDomainByUserIdRepository,
  removeUserFromDomainRepository,
  updateDomainRepository,
} from "../repository/domain.repository";
import {
  CreateDomain,
  Domain,
  DomainGroup,
  UpdateDomain,
} from "../dtos/types/domain";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

// -----------------------
// Create
// -----------------------
export const createDomainService = async (
  newDomain: CreateDomain,
  userId: string
) => {
  return await createDomainRepository(newDomain, userId);
};

// -----------------------
// Get All
// -----------------------
export const getAllDomainService = async (
  page: number = 1,
  limit: number = 10,
  search?: any
) => {
  const { data, total } = await getAllDomainRepository(page, limit, search);

  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
};

// -----------------------
// Get by Id
// -----------------------
export const getDomainByIdService = async (id: number): Promise<Domain> => {
  const domain = await getDomainByIdRepository(id);
  if (!domain) throw new AppError("Domain not found", HttpStatus.BAD_REQUEST);
  return domain;
};

// -----------------------
// Update
// -----------------------
export const updatedDomainService = async (
  id: number,
  updated: UpdateDomain,
  userId: string
) => {
  const updatedDomain = await updateDomainRepository(id, updated, userId);
  return updatedDomain;
};

// -----------------------
// Delete
// -----------------------
export const deleteDomainService = async (id: number): Promise<void> => {
  await deleteDomainRepository(id);
};

// -----------------------
// Get By Group user
// -----------------------
export const getDomainByGroupUserService = async (
  userId: string
): Promise<DomainGroup[]> => {
  const domains = await getDomainByGroupUserRepository(userId);

  // Group by domain_id
  const domainMap = new Map<number, DomainGroup>();

  for (const row of domains) {
    const domainId = row.domain_id;

    // If not yet added, create the base domain object
    if (!domainMap.has(domainId)) {
      domainMap.set(domainId, {
        id: domainId,
        domain_name: row.domain_name,
        domain_link: row.domain_link,
        protocol_id: row.protocol_id,
        subdomain_id: row.subdomain_id,
        domain_user: row.domain_user,
        user_password: row.user_password,
        domain_email: row.domain_email,
        email_password: row.email_password,
        link_entity: row.link_entity,
        drive_link: row.drive_link,
        short_desc: row.short_desc,
        subdomain:row.subdomain,
        long_desc: row.long_desc,
        note: row.note,
        tel: row.tel,
        created_at: row.created_at,
        created_by: row.created_by,
        updated_at: row.updated_at,
        updated_by: row.updated_by,
        entity_address: row.entity_address,

        // Initialize nested arrays
        pages: [],
        articles: [],
        backlinks: [],
      });
    }

    const domainGroup = domainMap.get(domainId)!;

    // === PAGE ===
    if (row.path || row.canonical_url) {
      const existingPage = domainGroup.pages.find(
        (p) => p.path === row.path && p.canonical_url === row.canonical_url
      );
      if (!existingPage) {
        domainGroup.pages.push({
          path: row.path,
          canonical_url: row.canonical_url,
          indexable: row.indexable,
          meta_title: row.meta_title,
          meta_description: row.meta_description,
          content_hash: row.content_hash,
        });
      }
    }

    // === ARTICLE ===
    if (row.article_name || row.external_url) {
      const existingArticle = domainGroup.articles.find(
        (a) => a.article_name === row.article_name
      );
      if (!existingArticle) {
        domainGroup.articles.push({
          external_url: row.external_url,
          vendor_link: row.vendor_link,
          article_name: row.article_name,
          article_note: row.article_note,
          article_tag: row.article_tag,
          content_type: row.content_type,
          article_status: row.article_status,
          article_indexed: row.article_indexed,
          word_count: row.word_count,
        });
      }
    }

    // === BACKLINK ===
    if (row.source_domain || row.source_url) {
      const existingBacklink = domainGroup.backlinks.find(
        (b) =>
          b.source_url === row.source_url && b.target_url === row.target_url
      );
      if (!existingBacklink) {
        domainGroup.backlinks.push({
          source_domain: row.source_domain,
          backlink_note: row.backlink_note,
          source_url: row.source_url,
          target_url: row.target_url,
          backlink_status: row.backlink_status,
          backlink_indexed: row.backlink_indexed,
          price_usd: row.price_usd,
        });
      }
    }
  }

  // Convert Map values to array
  return Array.from(domainMap.values());
};

// -----------------------
// Assign Domains
// -----------------------
export const assignDomainService = async (domainId: number, userId: string) => {
  return await assignDomainRepository(domainId, userId);
};

// -----------------------
// Get By User ID
// -----------------------
export const getDomainByUserIdService = async (
  userId: string,
  page: number = 1,
  limit: number = 10,
  search?: any
): Promise<{ data: { domains: DomainGroup[] }, pagination: any }> => {
  const { data, total } = await getDomainByUserIdRepository(userId, page, limit, search);
  const totalPages = Math.ceil(total / limit);

  // Group by domain_id
  const domainMap = new Map<number, DomainGroup>();

  for (const row of data) {
    const domainId = row.domain_id;

    // If not yet added, create the base domain object
    if (!domainMap.has(domainId)) {
      domainMap.set(domainId, {
        id: domainId,
        domain_name: row.domain_name,
        domain_link: row.domain_link,
        protocol_id: row.protocol_id,
        subdomain_id: row.subdomain_id,
        domain_user: row.domain_user,
        user_password: row.user_password,
        domain_email: row.domain_email,
        email_password: row.email_password,
        link_entity: row.link_entity,
        user_id: row.user_id,
        drive_link: row.drive_link,
        short_desc: row.short_desc,
        long_desc: row.long_desc,
        subdomain:row.subdomain,
        note: row.note,
        tel: row.tel,
        created_at: row.created_at,
        created_by: row.created_by,
        updated_at: row.updated_at,
        updated_by: row.updated_by,
        entity_address: row.entity_address,

        // Initialize nested arrays
        pages: [],
        articles: [],
        backlinks: [],
      });
    }

    const domainGroup = domainMap.get(domainId)!;

    // === PAGE ===
    if (row.path || row.canonical_url) {
      const existingPage = domainGroup.pages.find(
        (p) => p.path === row.path && p.canonical_url === row.canonical_url
      );
      if (!existingPage) {
        domainGroup.pages.push({
          path: row.path,
          canonical_url: row.canonical_url,
          indexable: row.indexable,
          meta_title: row.meta_title,
          meta_description: row.meta_description,
          content_hash: row.content_hash,
        });
      }
    }

    // === ARTICLE ===
    if (row.article_name || row.external_url) {
      const existingArticle = domainGroup.articles.find(
        (a) => a.article_name === row.article_name
      );
      if (!existingArticle) {
        domainGroup.articles.push({
          external_url: row.external_url,
          vendor_link: row.vendor_link,
          article_name: row.article_name,
          article_note: row.article_note,
          article_tag: row.article_tag,
          content_type: row.content_type,
          article_status: row.article_status,
          article_indexed: row.article_indexed,
          word_count: row.word_count,
        });
      }
    }

    // === BACKLINK ===
    if (row.source_domain || row.source_url) {
      const existingBacklink = domainGroup.backlinks.find(
        (b) =>
          b.source_url === row.source_url && b.target_url === row.target_url
      );
      if (!existingBacklink) {
        domainGroup.backlinks.push({
          source_domain: row.source_domain,
          backlink_note: row.backlink_note,
          source_url: row.source_url,
          target_url: row.target_url,
          backlink_status: row.backlink_status,
          backlink_indexed: row.backlink_indexed,
          price_usd: row.price_usd,
        });
      }
    }
  }

  return {
    data: { domains: Array.from(domainMap.values()) },
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };

};

// -----------------------
// Delete User From domain
// -----------------------
export const removeUserFromDomainService = async (id: number) => {
  const removeUserFromDomain = await removeUserFromDomainRepository(id);
  return removeUserFromDomain;
};
