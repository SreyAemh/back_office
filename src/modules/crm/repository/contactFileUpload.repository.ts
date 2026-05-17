import { crmDb } from "../../../core/db/db";
import { getUserPools } from "../utils/repo/getUserPools";
import { getUserAvailable } from "../utils/repo/getUserAvailable";
import { 
  Contact, Alias, Registration, ContactPointPhone, ContactPointEmail, 
  ContactPointTelegram, ContactPointLine, DepositCases, CallLog 
} from "../dtos/types/contactFileUpload.type";
import { VipStatusType } from "../dtos/types/vipStatus.type";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";

/**
 * Save a contact, its call log, alias and deposit case in a single transaction.
 * @param contact Contact data
 * @param contactPointPhone Contact Point for Phone data
 * @param contactPointEmail Contact Point for Email data
 * @param contactPointTelegram Contact Point for Telegram data
 * @param contactPointLine Contact Point for Line data
 * @param alias Alias data
 * @param registration Registration data
 * @param depositCases Case data
 * @param callLog CallLog data
 * @returns Inserted contact ID
 */
export const saveAll = async (
  contact: Contact,
  contactPointPhone: ContactPointPhone, 
  contactPointEmail: ContactPointEmail, 
  contactPointTelegram: ContactPointTelegram, 
  contactPointLine: ContactPointLine,
  alias: Alias,
  registration: Registration,
  depositCases: DepositCases,
  callLog: CallLog
): Promise<number> => {
  const conn = await crmDb.getConnection();

  try {
    await conn.beginTransaction();

    let contactId = 0;
    let selectedContact: Contact | null = null;

    // First check: check with alias(username)
    if (alias.alias) {

      // Find exist contact from username
      const [contactRow]: any = await conn.query(
        `
        SELECT * FROM contacts c
          LEFT JOIN alias a 
            ON a.contact_id = c.contact_id 
        WHERE a.alias  = ? limit 1
        `,
        [alias.alias]
      );

      selectedContact = contactRow[0] ?? null;
      contactId = contactRow[0]?.contact_id;
    };

    // second check: check with phone number
    // If exists → reuse the ID
    if (!selectedContact && contact.tel) {

      // Find exist contact from tel
      const [contactRow]: any = await conn.query(
        `SELECT * FROM contacts WHERE tel = ? limit 1`,
          [contact.tel]
      );
      
      selectedContact = contactRow[0] ?? null;
      contactId = contactRow[0]?.contact_id;

    } ;
    
    // If exists → update
    if (selectedContact) {

      // Update contacts
      await conn.query(
        `UPDATE contacts
          SET 
            tel = ?, 
            full_name = ?,
            contact_type = ?,
            register_date = ?,
            personal_note = ?,
            contact_line = ?,
            deleted_at = ?,
            dob = ?
          WHERE contact_id = ?`,
        [
          contact.tel ?? selectedContact.tel,
          contact.full_name ?? selectedContact.full_name,
          contact.contact_type ?? selectedContact.contact_type,
          contact.register_date ?? selectedContact.register_date,
          contact.personal_note ?? selectedContact.personal_note,
          contact.contact_line ?? selectedContact.contact_line,
          contact.deleted_at ?? selectedContact.deleted_at,
          contact.dob ?? selectedContact.dob,
          selectedContact.contact_id  // this is the WHERE param
        ]
      );

    } else {

      // Insert into contacts
      const [contactResult]: any = await conn.query(
        `INSERT INTO contacts
          (tel, full_name, contact_type, register_date, personal_note, contact_line, created_at, updated_at, deleted_at, dob)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          contact.tel,
          contact.full_name,
          contact.contact_type,
          contact.register_date,
          contact.personal_note,
          contact.contact_line,
          contact.created_at,
          contact.updated_at,
          contact.deleted_at,
          contact.dob
        ]
      );

      contactId = contactResult.insertId;
    };
    
    // Function to get contact channel
    async function getContactChannel(point: ContactPointPhone | ContactPointEmail | ContactPointTelegram | ContactPointLine){
        const [contactChannelRow]: any = await conn.query(
          `SELECT channel_code FROM contact_channels WHERE channel_code = ? LIMIT 1`,
          [point.channel_code]
        );
        if (!contactChannelRow.length) throw new AppError(`Contact channel with code ${point.channel_code} not found`, HttpStatus.NOT_FOUND);
        return contactChannelRow[0]?.channel_code ?? "";
    };

    // Function for insert contact point
    async function insertContactPoint(point: ContactPointPhone | ContactPointEmail | ContactPointTelegram | ContactPointLine, contactId: number) {
      if (!point.value_raw) return 0;

      const channelCode = await getContactChannel(point);

      // Insert into contact point
      const [contactPointResult]: any = await conn.query(
        `INSERT INTO contact_points (
          contact_id, 
          channel_code, 
          value_raw, 
          value_norm, 
          is_primary, 
          verify_at,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          contactId, 
          channelCode, 
          point.value_raw, 
          point.value_norm, 
          point.is_primary, 
          point.verify_at,
          point.created_by,
          point.updated_by
        ]
      );

      return contactPointResult.insertId;
    };

    // Function to check 
    // Exist → reuse the ID
    // Not exist → Insert
    async function getContactPoint(point: ContactPointPhone | ContactPointEmail | ContactPointTelegram | ContactPointLine, contactId: number) {
      const [pointRow]: any = await conn.query(
        `SELECT * FROM contact_points WHERE contact_id = ? AND channel_code = ? AND value_raw = ? LIMIT 1`,
        [contactId, point.channel_code, point.value_raw]
      );

      let selectedPoint = pointRow[0] ?? null
      let pointId: number;
  
      if (pointRow[0]?.point_id) {
        pointId = pointRow[0]?.point_id;

        // FIX ME: should update or not when insert data again
        // Update contact point
        await conn.query(
            `UPDATE contact_points
              SET 
                value_raw = ?,
                value_norm = ?,
                updated_by = ?
              WHERE point_id = ?`,
            [
              point.value_raw ?? selectedPoint.value_raw,
              point.value_norm ?? selectedPoint.value_norm,
              point.updated_by,
              pointId   // this is the WHERE param
            ]
        );
      } else {
        pointId = await insertContactPoint(point, contactId);
      }
      
      return pointId
    };

    let contactPointPhoneId: number;
    let contactPointEmailId: number;
    let contactPointTelegramId: number;
    let contactPointLineId : number;

    // Get or insert contact points
    contactPointPhoneId = await getContactPoint(contactPointPhone, contactId);
    contactPointEmailId = await getContactPoint(contactPointEmail, contactId);
    contactPointTelegramId = await getContactPoint(contactPointTelegram, contactId);
    contactPointLineId = await getContactPoint(contactPointLine, contactId);

    const pointId = contactPointPhoneId || contactPointEmailId || contactPointTelegramId || contactPointLineId;

    // Find exist platform from input data
    const [platformRow]: any = await conn.query(
      `SELECT * FROM platforms WHERE platform_name = ? limit 1`,
        [alias.platform_id]
    );

    let platformId: number;

    // If exists → reuse the ID
    if (platformRow[0]?.id) {
      platformId = platformRow[0]?.id;
    } else {

      // Find exist platform name 'FI88' and set as default
      const [platformRow]: any = await conn.query(
      `SELECT * FROM platforms WHERE platform_name = ? limit 1`,
        ["FI88"]
      )

      platformId = platformRow[0]?.platform_id || null;
    }

    if (!platformRow.length) throw new AppError(`Platform not found`, HttpStatus.NOT_FOUND);


    platformId = platformRow[0]?.platform_id;

    // Find exist vip status from input data
    const [vipRow]: any = await conn.query(
      `SELECT * FROM vip_status WHERE name = ? limit 1`,
        [alias.vip_status]
    );

    let vipStatus: VipStatusType | null;

    // If exists → reuse the ID
    if (vipRow[0]?.id) {
      vipStatus = vipRow[0];
    } else {

      // Find exist vip status name 'Normal' and set as default
      const [vipRow]: any = await conn.query(
        `SELECT * FROM vip_status WHERE name = ? limit 1`,
          ["Normal"]
      );

      vipStatus = vipRow[0] ?? null;

    };

    if (!vipStatus) throw new AppError(`VIP status not found`, HttpStatus.NOT_FOUND);

      // Find exist alias
    const [aliasRow]: any = await conn.query(
      `SELECT * FROM alias WHERE alias = ? limit 1`,
        [alias.alias]
    );

    let aliasId: number;

    // If exists → reuse the ID
    if (aliasRow[0]?.alias_id) {
      aliasId = aliasRow[0]?.alias_id;
      let selectedAlias = aliasRow[0];

      // Update alias
      const [aliasResult]: any = await conn.query(
        `UPDATE alias
          SET 
            contact_id = ?, 
            platform_id = ?,
            alias = ?,
            alias_status = ?,
            life_cycle = ?,
            register_date = ?,
            line = ?,
            last_call_at = ?,
            last_call_status = ?,
            has_deposited = ?,
            last_deposit = ?,
            vip_status = ?,
            note = ?
          WHERE alias_id = ?`,
        [
          contactId ?? selectedAlias.contact_id,
          platformId ?? selectedAlias.platform_id,
          alias.alias ?? selectedAlias.alias,
          alias.alias_status ?? selectedAlias.alias_status,
          alias.life_cycle ?? selectedAlias.life_cycle,
          alias.register_date ?? selectedAlias.register_date,
          alias.line ?? selectedAlias.line,
          alias.last_call_at ?? selectedAlias.last_call_at,
          alias.last_call_status ?? selectedAlias.last_call_status,
          alias.has_deposited ?? selectedAlias.has_deposited,
          alias.last_deposit ?? selectedAlias.last_deposit,
          vipStatus.id ?? selectedAlias.vip_status,
          alias.note ?? selectedAlias.note,
          aliasId   // this is the WHERE param
        ]);

    } else {

      // Insert into alias
      const [aliasResult]: any = await conn.query(
        `INSERT INTO alias (
          contact_id, 
          platform_id, 
          alias, 
          alias_status, 
          life_cycle, 
          register_date, 
          line,
          last_call_at,
          last_call_status,
          has_deposited, 
          last_deposit, 
          vip_status, 
          note
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          contactId,
          platformId,
          alias.alias,
          alias.alias_status,
          alias.life_cycle,
          alias.register_date,
          alias.line,
          alias.last_call_at,
          alias.last_call_status,
          alias.has_deposited,
          alias.last_deposit,
          vipStatus.id,
          alias.note
        ]
      );

      aliasId = aliasResult.insertId; // New inserted alias id
    };

    // Find exist registration
    const [registrationRow]: any = await conn.query(
      `SELECT alias_id FROM registrations WHERE alias_id  = ? limit 1`,
        [aliasId]
    );
    
    if (!registrationRow[0]) {

      // Insert into registration
      await conn.query(
        `INSERT INTO registrations (
          alias_id, 
          register_at
        )
        VALUES (?, ?)`,
        [
          aliasId ?? null,
          registration.register_at
        ]
      ); 
    };

    async function getOrSelectUser(name: string | null): Promise<string> {
      
      // Check if user exists by name
      const [rows]: any = await conn.query(
        `SELECT id FROM user WHERE name = ? LIMIT 1`,
        [name]
      );

      if (rows.length) {
        return rows[0]?.id; // Found existing user
      }

      const { activeTSLPool, activeCRMPool  } = await getUserPools();

      // Try to find random user
      let user = await getUserAvailable(activeTSLPool, activeCRMPool)

      if (!user) {
        throw new AppError("No user available", HttpStatus.NOT_FOUND);
      }

      return user.id;
    };

    const userId = await getOrSelectUser(depositCases.current_user_id)

    if (vipStatus.name.toLowerCase() !== "vip private") {

      // Find exist deposit case
      const [depositCaseRow]: any = await conn.query(
        `SELECT * FROM deposit_cases WHERE alias_id = ? limit 1`,
          [aliasId]
      )

      let depositCaseId: number;

      // If exists → reuse the ID else create new
      if (depositCaseRow[0]?.id) {
        depositCaseId = depositCaseRow[0]?.id;
        let selectedDepositCase = depositCaseRow[0];

        // Update Deposit case
        const [depositCaseResult]: any = await conn.query(
          `UPDATE deposit_cases
            SET 
              alias_id = ?, 
              current_user_id = ?, 
              status = ?, 
              last_deposit_at = ?, 
              deposit_count = ?, 
              life_cycle = ?, 
              updated_at = ?, 
              number_of_switch = ?, 
              priority = ?, 
              description = ?, 
              frozen_at = ?, 
              frozen_count = ?, 
              history_note = ?, 
              case_note = ?
            WHERE id = ?`,
          [
            aliasId ?? selectedDepositCase.alias_id,
            userId ?? selectedDepositCase.user_id,
            depositCases.status ?? selectedDepositCase.status,
            depositCases.last_deposit_at ?? selectedDepositCase.last_deposit_at,
            depositCases.deposit_count ?? selectedDepositCase.deposit_count,
            depositCases.life_cycle ?? selectedDepositCase.life_cycle,
            depositCases.updated_at ?? selectedDepositCase.updated_at,
            depositCases.number_of_switch ?? selectedDepositCase.number_of_switch,
            depositCases.priority ?? selectedDepositCase.priority,
            depositCases.description ?? selectedDepositCase.description,
            depositCases.frozen_at ?? selectedDepositCase.frozen_at,
            depositCases.frozen_count ?? selectedDepositCase.frozen_count,
            depositCases.history_note ?? selectedDepositCase.history_note,
            depositCases.case_note ?? selectedDepositCase.case_note,
            depositCaseId   // this is the WHERE param
          ]);
      } else {

        // Insert into deposit_cases
        const [depositCaseResult]: any = await conn.query(
          `INSERT INTO deposit_cases (
              alias_id, 
              current_user_id, 
              status, 
              last_deposit_at, 
              deposit_count, 
              life_cycle, 
              updated_at, 
              number_of_switch, 
              priority, 
              description, 
              frozen_at, 
              frozen_count, 
              history_note, 
              case_note
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              aliasId,
              userId,
              depositCases.status,
              depositCases.last_deposit_at,
              depositCases.deposit_count,
              depositCases.life_cycle,
              depositCases.updated_at,
              depositCases.number_of_switch,
              depositCases.priority,
              depositCases.description,
              depositCases.frozen_at,
              depositCases.frozen_count,
              depositCases.history_note,
              depositCases.case_note
            ]
        ); 
        depositCaseId = depositCaseResult.insertId; // New inserted deposit_cases id
      };

      if (depositCaseId) {

        // Find exist open deposit case assignments
        const [depositCaseAssignmentRow]: any = await conn.query(
          `SELECT * FROM deposit_case_assignments WHERE case_id = ? limit 1`,
            [depositCaseId]
        );

        // If not exists → create new
        if (!depositCaseAssignmentRow.length) {

          // Insert into deposit_case_assignments
          await conn.query(
            `INSERT INTO deposit_case_assignments (
                case_id, 
                user_id 
              )
              VALUES (?, ?)`,
              [
                depositCaseId,
                userId
              ]
          ); 
        };
      };

      if (depositCaseId && depositCases.status === "frozen") {

        // Update Deposit case
        const [depositCaseResult]: any = await conn.query(
          `UPDATE deposit_cases
            SET 
              frozen_at = NOW() - INTERVAL ELT(
                FLOOR(1 + RAND() * 8), 
                  53, 46, 39, 32, 25, 18, 11, 4
                ) DAY
            WHERE id = ?`,
          [
            depositCaseId   // this is the WHERE param
          ]);
      };
    };

    if (callLog.call_start_at && pointId  && userId ) {

      // Insert into call_logs
      await conn.query(
      `INSERT INTO call_logs (
          alias_id, 
          point_id, 
          user_id, 
          call_status, 
          call_note, 
          call_start_at, 
          call_end_at, 
          next_action_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
          aliasId,
          pointId,
          userId,
          callLog.call_status,
          callLog.call_note,
          callLog.call_start_at,
          callLog.call_end_at,
          callLog.next_action_at
      ]
      );
    };
      
    await conn.commit();
    return contactId;

  } catch (err) {
    await conn.rollback();
    // console.error("Error in saveAll:", err);
    throw err;
  } finally {
    conn.release();
  }
};