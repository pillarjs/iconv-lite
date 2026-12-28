var assert = require('assert'),
    iconv = require(__dirname+'/../');

// These tests are mostly from https://github.com/kkaefer/utf7
// In case of ambiguity, we do the same as iconv. For example, we encode "optional direct" characters, but leave spaces and \n\r\t as-is.

// Decodes `input` split in two at every position, and one byte at a time.
function assertSplitsDecodeTo(input, enc, expected) {
    var buf = new Buffer(input);
    function decode(chunks) {
        var decoder = iconv.getDecoder(enc);
        return chunks.map(function(chunk) { return decoder.write(chunk); }).join("") + (decoder.end() || "");
    }
    var bytes = [];
    for (var i = 0; i < buf.length; i++) {
        assert.equal(decode([buf.slice(0, i), buf.slice(i)]), expected, input + " split at " + i);
        bytes.push(buf.slice(i, i + 1));
    }
    assert.equal(decode(bytes), expected, input + " byte by byte");
}

describe("UTF-7 codec", function() {
    it("encodes correctly", function() {
        // Examples from RFC 2152.
        assert.equal(iconv.encode('A\u2262\u0391.', 'utf-7').toString(), 'A+ImIDkQ-.');
        assert.equal(iconv.encode('\u65E5\u672C\u8A9E', 'utf-7').toString(), '+ZeVnLIqe-');

        assert.equal(iconv.encode('Hi Mom -\u263A-!', 'utf-7').toString(), 'Hi Mom -+Jjo--+ACE-');

        assert.equal(iconv.encode('Item 3 is \u00A31.', 'utf-7').toString(), 'Item 3 is +AKM-1.');

        // Custom examples that contain more than one mode shift.
        assert.equal(iconv.encode('Jyv\u00E4skyl\u00E4', 'utf-7').toString(), 'Jyv+AOQ-skyl+AOQ-');
        assert.equal(iconv.encode('\'\u4F60\u597D\' heißt "Hallo"', 'utf-7').toString(), '\'+T2BZfQ-\' hei+AN8-t +ACI-Hallo+ACI-');

        // The plus sign is represented as +-.
        assert.equal(iconv.encode('Hot + Spicy + Fruity', 'utf-7').toString(), 'Hot +- Spicy +- Fruity');

        // Slashes in the beginning.
        assert.equal(iconv.encode('\uffff\uedca\u9876\u5432\u1fed', 'utf-7').toString(), '+///typh2VDIf7Q-');

        // + sign around non-ASCII chars
        assert.equal(iconv.encode('\u00E4+\u00E4+\u00E4', 'utf-7').toString(), '+AOQAKwDkACsA5A-');
    });

    it("decodes correctly", function() {
        // Examples from RFC 2152.
        assert.equal(iconv.decode(new Buffer('A+ImIDkQ-.'), 'utf-7'), 'A\u2262\u0391.');
        assert.equal(iconv.decode(new Buffer('A+ImIDkQ.'), 'utf-7'), 'A\u2262\u0391.');

        assert.equal(iconv.decode(new Buffer('+ZeVnLIqe-'), 'utf-7'), '\u65E5\u672C\u8A9E');
        assert.equal(iconv.decode(new Buffer('+ZeVnLIqe'), 'utf-7'), '\u65E5\u672C\u8A9E');

        assert.equal(iconv.decode(new Buffer('Hi Mom -+Jjo--!'), 'utf-7'), 'Hi Mom -\u263A-!');
        assert.equal(iconv.decode(new Buffer('Hi+ACA-Mom+ACA--+Jjo--+ACE-'), 'utf-7'), 'Hi Mom -\u263A-!');
        assert.equal(iconv.decode(new Buffer('Item 3 is +AKM-1.'), 'utf-7'), 'Item 3 is \u00A31.');
        assert.equal(iconv.decode(new Buffer('Item+ACA-3+ACA-is+ACAAow-1.'), 'utf-7'), 'Item 3 is \u00A31.');

        // Custom examples that contain more than one mode shift.
        assert.equal(iconv.decode(new Buffer('Jyv+AOQ-skyl+AOQ-'), 'utf-7'), 'Jyv\u00E4skyl\u00E4');
        assert.equal(iconv.decode(new Buffer('Jyv+AOQ-skyl+AOQ'), 'utf-7'), 'Jyv\u00E4skyl\u00E4');
        assert.equal(iconv.decode(new Buffer('\'+T2BZfQ-\' hei+AN8-t "Hallo"'), 'utf-7'), '\'\u4F60\u597D\' heißt "Hallo"');
        assert.equal(iconv.decode(new Buffer('\'+T2BZfQ\' hei+AN8-t "Hallo"'), 'utf-7'), '\'\u4F60\u597D\' heißt "Hallo"');
        assert.equal(iconv.decode(new Buffer('\'+T2BZfQ-\'+ACA-hei+AN8-t+ACAAIg-Hallo+ACI-'), 'utf-7'), '\'\u4F60\u597D\' heißt "Hallo"');
        assert.equal(iconv.decode(new Buffer('\'+T2BZfQ-\'+ACA-hei+AN8-t+ACAAIg-Hallo+ACI'), 'utf-7'), '\'\u4F60\u597D\' heißt "Hallo"');

        // The plus sign is represented by +-.
        assert.equal(iconv.decode(new Buffer('Hot +- Spicy +- Fruity'), 'utf-7'), 'Hot + Spicy + Fruity');
        assert.equal(iconv.decode(new Buffer('Hot+ACAAKwAg-Spicy+ACAAKwAg-Fruity'), 'utf-7'), 'Hot + Spicy + Fruity');

        // Slashes in the beginning.
        assert.equal(iconv.decode(new Buffer('+///typh2VDIf7Q-'), 'utf-7'), '\uffff\uedca\u9876\u5432\u1fed');
        assert.equal(iconv.decode(new Buffer('+///typh2VDIf7Q'), 'utf-7'), '\uffff\uedca\u9876\u5432\u1fed');
    
        // + sign around non-ASCII chars
        assert.equal(iconv.decode(new Buffer('+AOQ-+-+AOQ-+-+AOQ-'), 'utf-7'), '\u00E4+\u00E4+\u00E4');
        //assert.equal(iconv.decode(new Buffer('+AOQ++AOQ+-+AOQ'), 'utf-7'), '\u00E4+\u00E4+\u00E4');
        assert.equal(iconv.decode(new Buffer('+AOQAKwDkACsA5A-'), 'utf-7'), '\u00E4+\u00E4+\u00E4');
        assert.equal(iconv.decode(new Buffer('+AOQAKwDkACsA5A'), 'utf-7'), '\u00E4+\u00E4+\u00E4');


        // Tests from https://gist.github.com/peteroupc/08c5ecc8131a76062ffe

        assert.equal(iconv.decode(new Buffer("\r\n\t '!\"#'(),$-%@[]^&=<>;*_`{}./:|?"), 'utf-7'), "\r\n\t '!\"#'(),$-%@[]^&=<>;*_`{}./:|?");
        assert.equal(iconv.decode(new Buffer("x+--"), 'utf-7'), "x+-");
        assert.equal(iconv.decode(new Buffer("x+-y"), 'utf-7'), "x+y");

        // UTF-16 code unit
        assert.equal(iconv.decode(new Buffer("+DEE?"), 'utf-7'), "\u0c41?");
        assert.equal(iconv.decode(new Buffer("+DEE"), 'utf-7'), "\u0c41");

        // Surrogate pair
        assert.equal(iconv.decode(new Buffer("+2ADcAA?"), 'utf-7'), "\ud800\udc00?");
        assert.equal(iconv.decode(new Buffer("+2ADcAA"), 'utf-7'), "\ud800\udc00");
        
        // Two UTF-16 code units
        assert.equal(iconv.decode(new Buffer("+AMAA4A?"), 'utf-7'), "\u00c0\u00e0?");
        assert.equal(iconv.decode(new Buffer("+AMAA4A"), 'utf-7'), "\u00c0\u00e0");
        assert.equal(iconv.decode(new Buffer("+AMAA4A-Next"), 'utf-7'), "\u00c0\u00e0Next");
        assert.equal(iconv.decode(new Buffer("+AMAA4A!Next"), 'utf-7'), "\u00c0\u00e0!Next");

    });

    it("decodes the same when split across chunks", function() {
        assertSplitsDecodeTo("x+ImIDkQ-.", "utf-7", "x\u2262\u0391.");
        assertSplitsDecodeTo("+ZeVnLIqe-", "utf-7", "\u65E5\u672C\u8A9E");
        assertSplitsDecodeTo("a+-b", "utf-7", "a+b");
        assertSplitsDecodeTo("+--", "utf-7", "+-");
    });
});

describe("UTF-7-IMAP codec", function() {
    it("encodes correctly", function() {
        // Examples from RFC 2152.
        assert.equal(iconv.encode('A\u2262\u0391.', 'utf-7-imap').toString(), 'A&ImIDkQ-.');
        assert.equal(iconv.encode('\u65E5\u672C\u8A9E', 'utf-7-imap').toString(), '&ZeVnLIqe-');
        assert.equal(iconv.encode('Hi Mom -\u263A-!', 'utf-7-imap').toString(), 'Hi Mom -&Jjo--!');
        assert.equal(iconv.encode('Item 3 is \u00A31.', 'utf-7-imap').toString(), 'Item 3 is &AKM-1.');

        // Custom examples that contain more than one mode shift.
        assert.equal(iconv.encode('Jyv\u00E4skyl\u00E4', 'utf-7-imap').toString(), 'Jyv&AOQ-skyl&AOQ-');
        assert.equal(iconv.encode('\'\u4F60\u597D\' heißt "Hallo"', 'utf-7-imap').toString(), '\'&T2BZfQ-\' hei&AN8-t "Hallo"');

        // The ampersand sign is represented as &-.
        assert.equal(iconv.encode('Hot & Spicy & Fruity', 'utf-7-imap').toString(), 'Hot &- Spicy &- Fruity');

        // Slashes are converted to commas.
        assert.equal(iconv.encode('\uffff\uedca\u9876\u5432\u1fed', 'utf-7-imap').toString(), '&,,,typh2VDIf7Q-');

        // & sign around non-ASCII chars
        assert.equal(iconv.encode('\u00E4&\u00E4&\u00E4', 'utf-7-imap').toString(), '&AOQ-&-&AOQ-&-&AOQ-');
    });

    it("decodes correctly", function() {
        // Examples from RFC 2152.
        assert.equal(iconv.decode(new Buffer('A&ImIDkQ-.'), 'utf-7-imap'), 'A\u2262\u0391.');
        assert.equal(iconv.decode(new Buffer('&ZeVnLIqe-'), 'utf-7-imap'), '\u65E5\u672C\u8A9E');
        assert.equal(iconv.decode(new Buffer('Hi Mom -&Jjo--!'), 'utf-7-imap'), 'Hi Mom -\u263A-!');
        assert.equal(iconv.decode(new Buffer('Item 3 is &AKM-1.'), 'utf-7-imap'), 'Item 3 is \u00A31.');

        // Custom examples that contain more than one mode shift.
        assert.equal(iconv.decode(new Buffer('Jyv&AOQ-skyl&AOQ-'), 'utf-7-imap'), 'Jyv\u00E4skyl\u00E4');
        assert.equal(iconv.decode(new Buffer('\'&T2BZfQ-\' hei&AN8-t "Hallo"'), 'utf-7-imap'), '\'\u4F60\u597D\' heißt "Hallo"');

        // The ampersand sign is represented by &-.
        assert.equal(iconv.decode(new Buffer('Hot &- Spicy &- Fruity'), 'utf-7-imap'), 'Hot & Spicy & Fruity');

        // Slashes are converted to commas.
        assert.equal(iconv.decode(new Buffer('&,,,typh2VDIf7Q-'), 'utf-7-imap'), '\uffff\uedca\u9876\u5432\u1fed');

        // & sign around non-ASCII chars
        assert.equal(iconv.decode(new Buffer('&AOQ-&-&AOQ-&-&AOQ-'), 'utf-7-imap'), '\u00E4&\u00E4&\u00E4');
    });

    it("decodes the same when split across chunks", function() {
        assertSplitsDecodeTo("x&ImIDkQ-.", "utf-7-imap", "x\u2262\u0391.");
        assertSplitsDecodeTo("&ZeVnLIqe-", "utf-7-imap", "\u65E5\u672C\u8A9E");
        assertSplitsDecodeTo("a&-b", "utf-7-imap", "a&b");
        assertSplitsDecodeTo("&--", "utf-7-imap", "&-");
    });
});
